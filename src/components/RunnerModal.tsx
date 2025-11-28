import React, { useEffect, useState } from 'react'
import { Modal, Button, Progress, Typography } from 'antd'
import { runner } from '../services/RunnerService'

const { Text, Title } = Typography

export default function RunnerModal() {
  const [visible, setVisible] = useState(false)
  const [trainingLabel, setTrainingLabel] = useState<string>('')
  const [intervalLabel, setIntervalLabel] = useState<string>('')
  const [index, setIndex] = useState<number>(0)
  const [remaining, setRemaining] = useState<number>(0)
  const [total, setTotal] = useState<number>(0)

  useEffect(() => {
    const unsubStart = runner.on('start', (p: any) => {
      setVisible(true)
      setTrainingLabel(p.training?.label || '')
    })

    const unsubInterval = runner.on('intervalStart', (p: any) => {
      setVisible(true)
      setIntervalLabel(p.interval?.label || '')
      setIndex(p.index || 0)
      const secs = Number(p.interval?.interval) || 0
      setTotal(secs)
      setRemaining(secs)
    })

    const unsubTick = runner.on('tick', (p: any) => {
      if (typeof p.remaining === 'number') setRemaining(p.remaining)
    })

    const unsubFinished = runner.on('finished', () => {
      setVisible(false)
    })

    const unsubStopped = runner.on('stopped', () => {
      setVisible(false)
    })

    return () => {
      unsubStart()
      unsubInterval()
      unsubTick()
      unsubFinished()
      unsubStopped()
    }
  }, [])

  const percent = total > 0 ? Math.round(((total - remaining) / total) * 100) : 0

  return (
    <Modal
      title={<div><Title level={5} style={{ margin: 0 }}>{trainingLabel}</Title><Text type="secondary">Interval #{index + 1}</Text></div>}
      open={visible}
      footer={[
        <Button key="stop" danger onClick={() => runner.stop()}>Stop</Button>,
      ]}
      onCancel={() => runner.stop()}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <Text strong>Interval:</Text> <Text>{intervalLabel}</Text>
        </div>
        <div>
          <Progress percent={percent} status={percent >= 100 ? 'success' : 'active'} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Text>Remaining: <Text strong>{remaining}s</Text></Text>
          <Text type="secondary">Total: {total}s</Text>
        </div>
      </div>
    </Modal>
  )
}
