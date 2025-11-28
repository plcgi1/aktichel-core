import React, { useEffect, useState } from 'react'
import { Button, Form, Input, DatePicker, message, Select, Divider, Typography, Modal } from 'antd'
import dayjs from 'dayjs'
import { useNavigate, useLocation } from 'react-router-dom'
import trainingService, { Training } from '../services/TrainingService'

const { Text } = Typography

export default function AddTrainingScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const dateParam = params.get('date')
  const [templates, setTemplates] = useState<Training[]>([])
  const [form] = Form.useForm()

  useEffect(() => {
    loadTemplates()
    // set initial date
    const initial = dateParam ? dayjs(dateParam) : dayjs()
    form.setFieldsValue({ dateToRun: initial })
  }, [])

  async function loadTemplates() {
    const list = await trainingService.list()
    // populate templates with all trainings (so dropdown is filled)
    setTemplates(list)
  }

  function computeDurationSecs(intervals?: any[]) {
    if (!intervals || intervals.length === 0) return 60
    const s = intervals.reduce((acc, iv) => acc + (Number(iv.interval) || 0), 0)
    return s > 0 ? s : 60
  }

  async function findConflicts(startIso: string, durationSec: number) {
    const all = await trainingService.list()
    const start = dayjs(startIso)
    const end = start.add(durationSec, 'second')
    const conflicts = all.filter((t) => {
      if (!t.dateToRun) return false
      const tStart = dayjs(t.dateToRun)
      const tEnd = tStart.add(computeDurationSecs(t.intervals), 'second')
      return start.isBefore(tEnd) && end.isAfter(tStart)
    })
    return conflicts
  }

  async function handleAdd(values: any) {
    try {
      const startIso = values.dateToRun.toISOString()
      const duration = 60 // default when adding manually without intervals
      const conflicts = await findConflicts(startIso, duration)
      const doAdd = async () => {
        const payload: Omit<Training, 'id'> = {
          label: values.label,
          description: values.description,
          dateToRun: startIso,
        }
        await trainingService.add(payload)
        message.success('Training added')
        const d = dayjs(values.dateToRun).format('YYYY-MM-DD')
        navigate(`/?date=${d}`)
      }

      if (conflicts.length > 0) {
        Modal.confirm({
          title: 'Conflict detected',
          content: `There are ${conflicts.length} trainings that overlap. Do you want to continue and add anyway?`,
          onOk: doAdd,
        })
      } else {
        await doAdd()
      }
    } catch (e) {
      message.error('Failed to add')
    }
  }

  async function handleAddFromTemplate(templateId: string) {
    try {
      const tmpl = templates.find((t) => t.id === templateId)
      if (!tmpl) return message.error('Template not found')
      const newIntervals = (tmpl.intervals || []).map((iv, idx) => ({ ...iv, id: String(Date.now()) + '_' + idx }))
      const initial = dateParam ? dayjs(dateParam) : dayjs()
      const duration = computeDurationSecs(newIntervals)
      const conflicts = await findConflicts(initial.toISOString(), duration)

      const doAdd = async () => {
        const payload: Omit<Training, 'id'> = {
          label: tmpl.label,
          description: tmpl.description,
          dateToRun: initial.toISOString(),
          categoryId: tmpl.categoryId,
          intervals: newIntervals,
        }
        await trainingService.add(payload)
        message.success('Training added from template')
        const d = initial.format('YYYY-MM-DD')
        navigate(`/?date=${d}`)
      }

      if (conflicts.length > 0) {
        Modal.confirm({
          title: 'Conflict detected',
          content: `There are ${conflicts.length} trainings that overlap. Do you want to continue and add anyway?`,
          onOk: doAdd,
        })
      } else {
        await doAdd()
      }
    } catch (e) {
      message.error('Failed to add from template')
    }
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Button onClick={() => navigate(`/?date=${dateParam || dayjs().format('YYYY-MM-DD')}`)} style={{ marginBottom: 12 }}>
        Back to Calendar
      </Button>
      <Divider />
      <h2>Add Training</h2>
      <div style={{ display: 'flex', gap: 24 }}>
        <div style={{ flex: 1 }}>
          <Form form={form} layout="vertical" onFinish={handleAdd} initialValues={{ dateToRun: dateParam ? dayjs(dateParam) : dayjs() }}>
            <Form.Item name="label" label="Label" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input />
            </Form.Item>
            <Form.Item name="dateToRun" label="Date & Time" rules={[{ required: true }]}> 
              <DatePicker showTime />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit">Add</Button>
            </Form.Item>
          </Form>
        </div>

        <div style={{ width: 320 }}>
          <Text strong>Templates (global)</Text>
          <div style={{ marginTop: 8 }}>
            <Select style={{ width: '100%' }} placeholder="Select template to add" onSelect={(val) => handleAddFromTemplate(String(val))}>
              {templates.map((t) => (
                <Select.Option key={t.id} value={t.id}>{t.label}</Select.Option>
              ))}
            </Select>
          </div>
        </div>
      </div>
    </div>
  )
}
