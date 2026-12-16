import Login from './auth/login'
import Register from './auth/register'
import ForgotPassword from './auth/password-oublier'
import ResetPassword from './auth/reset-password'

export default function App() {
  switch (window.location.pathname.replace(/\/$/, '')) {
    case '/inscription':
      return <Register />
    case '/password-oublier':
      return <ForgotPassword />
    case '/reset-password':
      return <ResetPassword />
    default:
      return <Login />
  }
}
