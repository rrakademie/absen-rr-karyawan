const fs = require('fs')
const path = require('path')

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads')
const UPLOAD_SUBDIRS = {
  wfh: path.join(UPLOADS_ROOT, 'wfh'),
  leaves: path.join(UPLOADS_ROOT, 'leaves'),
  payslips: path.join(UPLOADS_ROOT, 'payslips'),
}

const ensureUploadDirs = () => {
  Object.values(UPLOAD_SUBDIRS).forEach((dirPath) => {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true })
    }
  })
}

ensureUploadDirs()

module.exports = {
  UPLOADS_ROOT,
  UPLOAD_SUBDIRS,
  ensureUploadDirs,
}

