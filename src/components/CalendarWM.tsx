import React, { useEffect, useState } from 'react'
import { Modal, Button, Progress, Typography } from 'antd'
import { runner } from '../services/RunnerService'
import dayjs from 'dayjs'
import { List } from 'antd/es/list'
import { Training } from '../services/TrainingService'

const { Text, Title } = Typography

export enum ECalendarMode {
    week = 'week',
    month = 'month'
}

export interface ICalendarWeekProps {
    allTrainings: Training[]
}

const Week = (props: ICalendarWeekProps) => {
    const [weekStart, setWeekStart] = useState<dayjs.Dayjs>(dayjs().startOf(ECalendarMode.week))
    const {allTrainings} = props

    function prevWeek() {
        setWeekStart((w) => w.subtract(1, ECalendarMode.week))
    }

    function nextWeek() {
        setWeekStart((w) => w.add(1, ECalendarMode.week))
    }

    return (
        <>
            <div>
                < style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                    <Button onClick={prevWeek}>Prev Week</Button>
                    <Button onClick={nextWeek}>Next Week</Button>
                </div>
            <div>
                <strong>Week of {weekStart.format('YYYY-MM-DD')}</strong>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
            {Array.from({ length: 7 }).map((_, i) => {
                const day = weekStart.add(i, 'day')
                const items = allTrainings.filter((t) => t.dateToRun && dayjs(t.dateToRun).isSame(day, 'day'))
                return (
                    <div
                        key={i}
                        style={{ flex: 1, border: '1px solid #eee', padding: 8, borderRadius: 4, cursor: 'pointer' }}
                        onClick={() => console.info('day',day)}>
                        <div style={{ marginBottom: 8 }}>
                            <strong>{day.format('ddd DD')}</strong>
                        </div>
                        {
                            items.length === 0
                                ? <div style={{ color: '#999' }}>No trainings</div>
                                : (
                                    <List size="small" dataSource={items} renderItem={(it) => <List.Item>{it.label}</List.Item>} />
                                )
                            }
                        }
                    </div>
                )
                })}
            </div>
        </>
    )
}
