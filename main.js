const demoCredentials = {
  username: 'Dickens',
  password: '01234'
}

const screens = [...document.querySelectorAll('.screen')]
const appScreen = document.querySelector('.pages')
const sidebar = document.querySelector('.sidebar')
const authMessage = document.querySelector('.auth-message')
const demoUser = { name: demoCredentials.username }
let toastTimer

function showScreen(screen) {
  screens.forEach(item => item.classList.toggle('active', item === screen))
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function showView(viewName) {
  const view = appScreen.querySelector(`[data-view="${viewName}"]`)
  if (!view) return

  appScreen.querySelectorAll('.subscreen').forEach(item => {
    item.classList.toggle('active', item === view)
  })
  sidebar.classList.remove('active')
  document.querySelectorAll('.navigator .bu').forEach(button => button.classList.remove('active'))

  const navButton = {
    feed: '.home',
    friends: '.addfrnd',
    notifications: '.notfica'
  }[viewName]
  if (navButton) document.querySelector(navButton).classList.add('active')

  if (viewName === 'notifications') {
    view.querySelectorAll('.notcard.new').forEach(card => card.classList.remove('new'))
    document.querySelector('.notbadge').classList.remove('active')
  }
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function enterApp() {
  authMessage.textContent = ''
  showScreen(appScreen)
  showView('feed')
}

function showToast(message) {
  let toast = document.querySelector('.toast')
  if (!toast) {
    toast = document.createElement('div')
    toast.className = 'toast'
    toast.setAttribute('role', 'status')
    toast.setAttribute('aria-live', 'polite')
    document.body.append(toast)
  }
  toast.textContent = message
  toast.classList.add('visible')
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2800)
}

function updateCounter(counter, delta) {
  const value = Number.parseInt(counter.textContent, 10) || 0
  counter.textContent = String(Math.max(0, value + delta)).padStart(2, '0')
}

document.querySelector('.loginpg').addEventListener('submit', event => {
  event.preventDefault()
  const username = document.querySelector('#userName').value.trim()
  const password = document.querySelector('#userPassword').value
  if (username.toLowerCase() !== demoCredentials.username.toLowerCase() || password !== demoCredentials.password) {
    authMessage.classList.remove('success')
    authMessage.textContent = 'That demo username or password is not correct.'
    return
  }
  enterApp()
})

document.querySelector('.signpg').addEventListener('submit', event => {
  event.preventDefault()
  const password = document.querySelector('#newuserPassword').value
  const confirmation = document.querySelector('#pascomfirm').value
  if (password !== confirmation) {
    showToast('Those passwords do not match.')
    return
  }
  showScreen(document.querySelector('.apcodes'))
})

document.querySelector('.apcodepg').addEventListener('submit', event => {
  event.preventDefault()
  showScreen(document.querySelector('.usernameset'))
})

document.querySelector('.usernamesetpg').addEventListener('submit', event => {
  event.preventDefault()
  demoUser.name = document.querySelector('#usernameinput').value.trim()
  document.querySelectorAll('.proname').forEach(item => {
    item.textContent = `NAME: ${demoUser.name.toUpperCase()}`
  })
  document.querySelectorAll('.nname').forEach(item => {
    item.textContent = demoUser.name
  })
  enterApp()
})

document.querySelector('.sendcodepg').addEventListener('submit', event => {
  event.preventDefault()
  showScreen(document.querySelector('.resetcode'))
  showToast('Demo only: no reset email was sent.')
})

document.querySelector('.entercodepg').addEventListener('submit', event => {
  event.preventDefault()
  showScreen(document.querySelector('.resnewpas'))
})

document.querySelector('.resnewpaspg').addEventListener('submit', event => {
  event.preventDefault()
  const password = document.querySelector('#resnewpasi').value
  const confirmation = document.querySelector('#resnewpascomfirm').value
  if (password !== confirmation) {
    showToast('Those passwords do not match.')
    return
  }
  showScreen(document.querySelector('.log'))
  authMessage.classList.add('success')
  authMessage.textContent = 'Password reset is a demo only; your login remains Dickens / 01234.'
})

document.querySelector('.requestrevpg').addEventListener('submit', event => {
  event.preventDefault()
  showScreen(document.querySelector('.log'))
  authMessage.classList.add('success')
  authMessage.textContent = 'Review request saved for this demo only; no message was sent.'
})

document.querySelector('.frndsech .fsbtn').addEventListener('click', () => {
  const query = document.querySelector('.putfrnd').value.trim().toLowerCase()
  document.querySelectorAll('.frnddata').forEach(person => {
    person.hidden = !person.textContent.toLowerCase().includes(query)
  })
})

document.querySelector('.putfrnd').addEventListener('input', event => {
  const query = event.currentTarget.value.trim().toLowerCase()
  document.querySelectorAll('.frnddata').forEach(person => {
    person.hidden = !person.textContent.toLowerCase().includes(query)
  })
})

document.querySelector('.prebtn').addEventListener('click', () => showScreen(document.querySelector('.sig')))
document.querySelector('.view-prereg').addEventListener('click', () => showScreen(document.querySelector('.prereg')))
document.querySelector('.prereg-login').addEventListener('click', () => showScreen(document.querySelector('.log')))
document.querySelector('.s-sign').addEventListener('click', () => showScreen(document.querySelector('.sig')))
document.querySelector('.s-login').addEventListener('click', () => showScreen(document.querySelector('.log')))
document.querySelector('.resetpas').addEventListener('click', () => showScreen(document.querySelector('.sencodef')))
document.querySelector('.emailapprove').addEventListener('click', () => showScreen(document.querySelector('.sig')))
document.querySelector('.coderesend').addEventListener('click', () => showScreen(document.querySelector('.sencodef')))

document.querySelector('.navigator').addEventListener('click', event => {
  const button = event.target.closest('.bu')
  if (!button) return
  if (button.classList.contains('home')) showView('feed')
  if (button.classList.contains('addfrnd')) showView('friends')
  if (button.classList.contains('notfica')) showView('notifications')
  if (button.classList.contains('menu')) sidebar.classList.toggle('active')
})

document.querySelector('.dmbtn').addEventListener('click', () => showToast('Direct messages are not connected in this demo.'))

sidebar.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.classList.contains('profbtn')) showView('profile')
  if (button.classList.contains('settingbtn')) showView('settings')
  if (button.classList.contains('aboutbtn')) showView('about')
  if (button.classList.contains('logoutbtn')) {
    showScreen(document.querySelector('.log'))
    authMessage.textContent = ''
  }
})

document.querySelectorAll('.back-to-feed').forEach(button => {
  button.addEventListener('click', () => showView('feed'))
})

document.querySelector('.pages').addEventListener('click', event => {
  const button = event.target.closest('button, .followthis, .showmorecaption, .crname, .infofrnd')
  if (!button) return

  if (button.matches('.upvote, .downvote')) {
    const article = button.closest('.Meme')
    const opposite = button.matches('.upvote') ? article.querySelector('.downvote') : article.querySelector('.upvote')
    const counter = button.matches('.upvote') ? article.querySelector('.upcounter') : article.querySelector('.downcounter')
    const oppositeCounter = button.matches('.upvote') ? article.querySelector('.downcounter') : article.querySelector('.upcounter')
    if (button.classList.contains('selected')) {
      button.classList.remove('selected')
      button.querySelector('svg').classList.remove('filled')
      updateCounter(counter, -1)
    } else {
      if (opposite.classList.contains('selected')) {
        opposite.classList.remove('selected')
        opposite.querySelector('svg').classList.remove('filled')
        updateCounter(oppositeCounter, -1)
      }
      button.classList.add('selected')
      button.querySelector('svg').classList.add('filled')
      updateCounter(counter, 1)
    }
    return
  }

  if (button.matches('.followthis, .accept')) {
    const following = button.dataset.following !== 'true'
    button.dataset.following = String(following)
    button.textContent = following ? 'following' : 'follow'
    return
  }

  if (button.matches('.showmorecaption')) {
    const caption = button.closest('.captiona')
    caption.classList.toggle('expanded')
    button.textContent = caption.classList.contains('expanded') ? 'show less' : 'show more'
    return
  }

  if (button.matches('.conserbtn')) showToast('Comments are not connected in this demo.')
  if (button.matches('.reportmeme')) showToast('Report submitted in this demo only.')
  if (button.matches('.propost')) showToast('Post creation will be connected to your backend.')
  if (button.matches('.fmesg')) showToast('Messaging will be connected to your backend.')
  if (button.matches('.crname, .infofrnd')) showView('friend-profile')
})

document.querySelector('.demo-notifications').addEventListener('change', event => {
  showToast(event.currentTarget.checked ? 'Demo notifications enabled.' : 'Demo notifications disabled.')
})

document.querySelector('.pre-year').textContent = String(new Date().getFullYear())
