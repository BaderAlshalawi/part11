const express = require('express')
const app = express()

// get the port from env variable
const PORT = process.env.PORT || 5000

app.get('/version', (req, res) => {
  res.type('text').send('1')
})

app.get('/health', (req, res) => {
  res.type('text').send('ok')
})

app.use(express.static('dist'))

const server = app.listen(PORT, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`server started on port ${PORT}`)
})

process.on('SIGTERM', () => {
  server.close(() => process.exit(0))
})
