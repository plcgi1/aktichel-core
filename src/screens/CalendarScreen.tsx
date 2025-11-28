import React, { useState, useEffect } from 'react'
import { Calendar, Badge, List, Button, Form, Input, DatePicker, message, Select, Drawer, Modal } from 'antd'
import dayjs from 'dayjs'
import trainingService, { Training } from '../services/TrainingService'
import { runner } from '../services/RunnerService'
import { useNavigate, useLocation } from 'react-router-dom'

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(dayjs())
  const [trainings, setTrainings] = useState<Training[]>([])
  const [templates, setTemplates] = useState<Training[]>([])
  const [allTrainings, setAllTrainings] = useState<Training[]>([])
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [weekStart, setWeekStart] = useState<dayjs.Dayjs>(dayjs().startOf('week'))
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    // if date provided in query params, use it as selected
    const params = new URLSearchParams(location.search)
    const dateParam = params.get('date')
    const dateToUse = dateParam ? dayjs(dateParam) : selectedDate || dayjs()
    setSelectedDate(dateToUse)
    loadForDate(dateToUse)
    loadTemplates()
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search])

  async function loadTemplates() {
    const list = await trainingService.list()
    setTemplates(list)
  }

  async function loadForDate(d: dayjs.Dayjs) {
    setLoading(true)
    const res = await trainingService.getByDate(d.toISOString())
    setTrainings(res)
    setLoading(false)
  }

  async function loadAll() {
    const list = await trainingService.list()
    setAllTrainings(list)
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

  function dateCellRender(value: dayjs.Dayjs) {
    // show a dot if there is a training on this date
    const t = allTrainings.find((x) => x.dateToRun && dayjs(x.dateToRun).isSame(value, 'day'))
    if (t) return <Badge status="success" text={t.label} />
    return null
  }

  function onSelect(value: dayjs.Dayjs) {
    setSelectedDate(value)
    loadForDate(value)
    setDrawerOpen(true)
  }

  function prevWeek() {
    setWeekStart((w) => w.subtract(1, 'week'))
  }

  function nextWeek() {
    setWeekStart((w) => w.add(1, 'week'))
  }

  function openWeekDay(day: dayjs.Dayjs) {
    onSelect(day)
  }

  function closeDrawer() {
    setDrawerOpen(false)
    navigate('/')
  }

  async function handleAdd(values: any) {
    try {
      const startIso = values.dateToRun.toISOString()
      const duration = 60
      const conflicts = await findConflicts(startIso, duration)
      const doAdd = async () => {
        const payload: Omit<Training, 'id'> = {
          label: values.label,
          description: values.description,
          dateToRun: startIso,
        }
        await trainingService.add(payload)
        message.success('Training added')
        form.resetFields()
        loadForDate(values.dateToRun)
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
      // clone template: copy intervals with new ids and set dateToRun to selectedDate
      const newIntervals = (tmpl.intervals || []).map((iv, idx) => ({ ...iv, id: String(Date.now()) + '_' + idx }))
      // preserve time from template if exists, otherwise use 10:00
      let dt = selectedDate || dayjs()
      if (tmpl.dateToRun) {
        const src = dayjs(tmpl.dateToRun)
        dt = dt.hour(src.hour()).minute(src.minute()).second(src.second())
      } else {
        dt = dt.hour(10).minute(0).second(0)
      }
      const duration = computeDurationSecs(newIntervals)
      const conflicts = await findConflicts(dt.toISOString(), duration)

      const doAdd = async () => {
        const payload: Omit<Training, 'id'> = {
          label: tmpl.label,
          description: tmpl.description,
          dateToRun: dt.toISOString(),
          categoryId: tmpl.categoryId,
          intervals: newIntervals,
        }
        await trainingService.add(payload)
        message.success('Training added from template')
        loadForDate(dt)
        loadTemplates()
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

  async function handleDelete(id: string) {
    await trainingService.delete(id)
    message.success('Deleted')
    if (selectedDate) loadForDate(selectedDate)
  }

  async function handleStart(id: string) {
    try {
      await runner.initOnUserGesture()
    } catch (e) {
      // ignore
    }
    await trainingService.startTraining(id)
    message.info('Training started')
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Календарь</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button onClick={() => setViewMode(viewMode === 'month' ? 'week' : 'month')}>{viewMode === 'month' ? 'Week View' : 'Month View'}</Button>
        </div>
      </div>

      {viewMode === 'month' ? (
        <>
          <Calendar
            fullscreen={true}
            onSelect={onSelect as any}
            dateCellRender={dateCellRender as any}
          />
          <div style={{ marginTop: 12 }}>
            <em>Click a date to view trainings for that day (drawer) or add a new one.</em>
          </div>
        </>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button onClick={prevWeek}>Prev Week</Button>
              <Button onClick={nextWeek}>Next Week</Button>
            </div>
            <div><strong>Week of {weekStart.format('YYYY-MM-DD')}</strong></div>
            <div />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {Array.from({ length: 7 }).map((_, i) => {
              const day = weekStart.add(i, 'day')
              const items = allTrainings.filter((t) => t.dateToRun && dayjs(t.dateToRun).isSame(day, 'day'))
              return (
                <div key={i} style={{ flex: 1, border: '1px solid #eee', padding: 8, borderRadius: 4, cursor: 'pointer' }} onClick={() => openWeekDay(day)}>
                  <div style={{ marginBottom: 8 }}><strong>{day.format('ddd DD')}</strong></div>
                  {items.length === 0 ? <div style={{ color: '#999' }}>No trainings</div> : (
                    <List size="small" dataSource={items} renderItem={(it) => <List.Item>{it.label}</List.Item>} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Drawer title={selectedDate?.format('YYYY-MM-DD')} placement="right" onClose={closeDrawer} open={drawerOpen} width={720}>
        <div style={{ display: 'flex', gap: 24 }}>
          <div style={{ flex: 1 }}>
            <h3>Trainings</h3>
            <List
              loading={loading}
              dataSource={trainings}
              renderItem={(item) => (
                <List.Item actions={[<Button danger onClick={() => handleDelete(item.id)}>Delete</Button>, <Button type="primary" onClick={() => handleStart(item.id)}>Start</Button>]}> 
                  <List.Item.Meta title={item.label} description={item.description} />
                </List.Item>
              )}
            />
            <div style={{ marginTop: 12 }}>
              <Button type="default" onClick={() => navigate(`/add?date=${selectedDate?.format('YYYY-MM-DD')}`)}>Add training (full screen)</Button>
            </div>
          </div>

          <div style={{ width: 360 }}>
            <h3>Add Training</h3>
            <div style={{ marginBottom: 12 }}>
              <div style={{ marginBottom: 6 }}>Add from template</div>
              <Select style={{ width: '100%' }} placeholder="Select template" onSelect={(val) => handleAddFromTemplate(String(val))}>
                {templates.map((t) => (
                  <Select.Option key={t.id} value={t.id}>{t.label}</Select.Option>
                ))}
              </Select>
            </div>
            <Form form={form} layout="vertical" onFinish={handleAdd} initialValues={{ dateToRun: selectedDate }}>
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
        </div>
      </Drawer>
    </div>
  )
}
