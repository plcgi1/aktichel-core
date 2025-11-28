import React, { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, List, Divider, message, Upload, DatePicker } from 'antd'
import dayjs from 'dayjs'
import trainingService, { Training, Interval } from '../services/TrainingService'
import { runner } from '../services/RunnerService'

export default function TrainingsScreen() {
  const [trainings, setTrainings] = useState<Training[]>([])
  const [loading, setLoading] = useState(false)
  const [edit, setEdit] = useState<Training | null>(null)
  const [visible, setVisible] = useState(false)
  const [form] = Form.useForm()
  const [intervalForm] = Form.useForm()

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const list = await trainingService.list()
    setTrainings(list)
    setLoading(false)
  }

  function openNew() {
    setEdit(null)
    form.resetFields()
    setVisible(true)
  }

  function openEdit(t: Training) {
    setEdit(t)
    form.setFieldsValue(t)
    setVisible(true)
  }

  async function handleSave(values: any) {
    try {
      const payload = { ...values }
      if (values.dateToRun) payload.dateToRun = values.dateToRun.toISOString()
      if (edit) {
        await trainingService.update(edit.id, payload)
        message.success('Updated')
      } else {
        await trainingService.add(payload)
        message.success('Created')
      }
    } catch (e) {
      message.error('Save failed')
    }
    setVisible(false)
    load()
  }

  async function handleDelete(id: string) {
    await trainingService.delete(id)
    message.success('Deleted')
    load()
  }

  async function handleStart(id: string) {
    try {
      // ensure AudioContext created/resumed on user gesture
      await runner.initOnUserGesture()
    } catch (e) {
      // ignore
    }
    await trainingService.startTraining(id)
    message.info('Training started')
  }

  function handleExport() {
    try {
      const json = trainingService.exportData()
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `actichel_export_${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.json`
      a.click()
      URL.revokeObjectURL(url)
      message.success('Export prepared')
    } catch (e) {
      message.error('Export failed')
    }
  }

  function handleImportFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      Modal.confirm({
        title: 'Import data',
        content: 'This will overwrite current trainings. Continue?',
        onOk: async () => {
          try {
            trainingService.importData(text)
            message.success('Import successful')
            load()
          } catch (e: any) {
            message.error('Import failed: ' + (e?.message || String(e)))
          }
        },
      })
    }
    reader.onerror = () => message.error('Failed to read file')
    reader.readAsText(file)
  }

  const uploadProps = {
    beforeUpload: (file: File) => {
      handleImportFile(file)
      // prevent antd from auto uploading
      return false
    },
    showUploadList: false,
  }

  async function addInterval(trainingId: string, values: any) {
    const iv: Interval = { id: '', label: values.label, interval: Number(values.interval) }
    await trainingService.addInterval(trainingId, iv)
    message.success('Interval added')
    load()
  }

  async function deleteInterval(trainingId: string, intervalId: string) {
    await trainingService.deleteInterval(trainingId, intervalId)
    message.success('Interval deleted')
    load()
  }

  const columns = [
    { title: 'Label', dataIndex: 'label', key: 'label' },
    { title: 'Description', dataIndex: 'description', key: 'description' },
    { title: 'When', key: 'when', render: (_: any, record: Training) => record.dateToRun ? dayjs(record.dateToRun).format('YYYY-MM-DD HH:mm') : '-' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: Training) => (
        <div style={{ display: 'flex', gap: 8 }}>
          <Button onClick={() => openEdit(record)}>Edit</Button>
          <Button danger onClick={() => handleDelete(record.id)}>Delete</Button>
          <Button type="primary" onClick={() => handleStart(record.id)}>Start</Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <h2>Trainings</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Button type="primary" onClick={openNew}>New Training</Button>
        <Button onClick={handleExport}>Export JSON</Button>
        <Upload {...uploadProps}>
          <Button>Import JSON</Button>
        </Upload>
      </div>
      <Table rowKey="id" dataSource={trainings} columns={columns as any} loading={loading} />

      <Modal title={edit ? 'Edit Training' : 'New Training'} open={visible} onCancel={() => setVisible(false)} footer={null} width={800}>
        <div style={{ display: 'flex', gap: 24 }}>
          <div style={{ flex: 1 }}>
            <Form layout="vertical" form={form} onFinish={handleSave} initialValues={edit || {}}>
              <Form.Item name="label" label="Label" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="description" label="Description">
                <Input />
              </Form.Item>
              <Form.Item name="dateToRun" label="Date & Time">
                <DatePicker showTime />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit">Save</Button>
              </Form.Item>
            </Form>
          </div>

          <div style={{ width: 320 }}>
            <h4>Intervals</h4>
            {edit ? (
              <>
                <List
                  dataSource={edit.intervals || []}
                  renderItem={(it) => (
                    <List.Item actions={[<Button danger onClick={() => deleteInterval(edit.id, it.id)}>Delete</Button>]}> 
                      <List.Item.Meta title={it.label} description={`Seconds: ${it.interval}`} />
                    </List.Item>
                  )}
                />
                <Divider />
                <Form form={intervalForm} layout="vertical" onFinish={(v) => { addInterval(edit.id, v); intervalForm.resetFields() }}>
                  <Form.Item name="label" label="Label" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                  <Form.Item name="interval" label="Seconds" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                  <Form.Item>
                    <Button htmlType="submit">Add Interval</Button>
                  </Form.Item>
                </Form>
              </>
            ) : (
              <div style={{ color: '#888' }}>Save training to edit intervals</div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
