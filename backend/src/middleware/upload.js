const crypto = require('crypto')
const path = require('path')
const multer = require('multer')
const { UPLOAD_SUBDIRS } = require('../config/storage')

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
])

const ALLOWED_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg'])

const createUploadMiddleware = (folderKey, maxCount = 5) => {
  const targetDir = UPLOAD_SUBDIRS[folderKey] || UPLOAD_SUBDIRS.wfh

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase()
      const uid = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
      cb(null, `${Date.now()}-${uid}${ext}`)
    },
  })

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Format file hanya boleh PDF, PNG, atau JPG/JPEG.'))
    }
    return cb(null, true)
  }

  const upload = multer({
    storage,
    fileFilter,
    limits: {
      fileSize: 3 * 1024 * 1024, // Maks 3 MB per file
      files: maxCount,
    },
  })

  return upload.array('files', maxCount)
}

module.exports = {
  createUploadMiddleware,
}

