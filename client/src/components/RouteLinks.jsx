import { Link, NavLink, useLocation } from 'react-router-dom'

function shouldReplace(locationPath, destinationPath, replace) {
  if (replace !== undefined) return replace
  const targetPath = typeof destinationPath === 'string' ? destinationPath.split(/[?#]/, 1)[0] : ''
  return locationPath !== '/' || targetPath === locationPath
}

export function RouteLink({ to, replace, ...props }) {
  const { pathname } = useLocation()
  return (
    <Link to={to} replace={shouldReplace(pathname, to, replace)} {...props} />
  )
}

export function RouteNavLink({ to, replace, ...props }) {
  const { pathname } = useLocation()
  return (
    <NavLink to={to} replace={shouldReplace(pathname, to, replace)} {...props} />
  )
}
