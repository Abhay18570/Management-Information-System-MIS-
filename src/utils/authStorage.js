const USER_KEY = 'codebUser'
const TOKEN_KEY = 'codebToken'

export function getStoredUser() {
  try {
    const value = localStorage.getItem(USER_KEY)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export function saveStoredUser(user) {
  const safeUser = {
    userId: user.userId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  }
  localStorage.setItem(USER_KEY, JSON.stringify(safeUser))
}

export function clearStoredUser() {
  localStorage.removeItem(USER_KEY)
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
