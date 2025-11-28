import React from 'react'
import { Layout, Menu } from 'antd'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import CalendarScreen from './screens/CalendarScreen'
import TrainingsScreen from './screens/TrainingsScreen'
import AddTrainingScreen from './screens/AddTrainingScreen'
import RunnerModal from './components/RunnerModal'
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';

const { Header, Content } = Layout

export default function App() {
  const location = useLocation()
  const { t }  = i18n
  return (
      <I18nextProvider i18n={i18n}>
    <Layout style={{ minHeight: '100vh' }}>
      <Header>
        <div style={{ float: 'left', color: '#fff', marginRight: 20 }}>Actichel</div>
        <Menu theme="dark" mode="horizontal" selectedKeys={[location.pathname]}>
          <Menu.Item key="/">
            <Link to="/">{t('calendar')}</Link>
          </Menu.Item>
          <Menu.Item key="/trainings">
            <Link to="/trainings">{t('trainings')}</Link>
          </Menu.Item>
        </Menu>
      </Header>
      <Content style={{ padding: 20 }}>
        <Routes>
          <Route path="/" element={<CalendarScreen />} />
          <Route path="/add" element={<AddTrainingScreen />} />
          <Route path="/trainings" element={<TrainingsScreen />} />
        </Routes>
        <RunnerModal />
      </Content>
    </Layout>
      </I18nextProvider>
  )
}
