const fs = require('fs')
const path = require('path')
const pdfParse = require('pdf-parse')
const mammoth = require('mammoth')
const llm = require('../llm')

const extractText = async (filePath) => {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.pdf') {
    const buf = fs.readFileSync(filePath)
    const { text } = await pdfParse(buf)
    return text
  }
  if (ext === '.docx') {
    const buf = fs.readFileSync(filePath)
    const { value } = await mammoth.extractRawText({ buffer: buf })
    return value
  }
  if (ext === '.txt') {
    return fs.readFileSync(filePath, 'utf-8')
  }
  throw new Error(`Unsupported file type: ${ext}`)
}

module.exports = {
  async parseResume (filePath) {
    const text = await extractText(filePath)
    return llm.analyzeResume(text)
  }
}
