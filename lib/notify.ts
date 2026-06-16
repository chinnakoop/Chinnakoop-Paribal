export async function sendLineNotify(message: string) {
  const token = process.env.LINE_NOTIFY_TOKEN
  if (!token) return

  try {
    await fetch('https://notify-api.line.me/api/notify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ message }),
    })
  } catch (e) {
    console.error('LINE Notify error:', e)
  }
}
