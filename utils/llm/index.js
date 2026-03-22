const axios = require('axios')

const API_KEY = process.env.LLM_API_KEY
const API_URL = process.env.LLM_API_URL || 'https://api.openai.com/v1'
const MODEL = process.env.LLM_MODEL || 'gpt-4'

const call = async (messages, options = {}) => {
  if (!API_KEY) {
    throw new Error('LLM_API_KEY not configured')
  }
  const { data } = await axios.post(`${API_URL}/chat/completions`, {
    model: options.model || MODEL,
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.max_tokens || 2000,
    response_format: options.response_format || undefined
  }, {
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    }
  })
  return data.choices[0].message.content
}

module.exports = {
  async analyzePersonality (text) {
    const content = await call([
      {
        role: 'system',
        content: 'You are an expert HR psychologist. Analyze the candidate\'s interview responses and return ONLY a JSON object with Big Five personality traits (openness, conscientiousness, extraversion, agreeableness, neuroticism) as decimal percentiles between 0 and 1.'
      },
      {
        role: 'user',
        content: `Analyze this interview text and return JSON with the Big Five traits:\n\n${text}`
      }
    ], {
      response_format: { type: 'json_object' }
    })
    const parsed = JSON.parse(content)
    return {
      openness: parsed.openness ?? 0.5,
      conscientiousness: parsed.conscientiousness ?? 0.5,
      extraversion: parsed.extraversion ?? 0.5,
      agreeableness: parsed.agreeableness ?? 0.5,
      'emotional range': parsed.neuroticism ?? 0.5
    }
  },

  async analyzeTone (text) {
    const content = await call([
      {
        role: 'system',
        content: 'You are an expert in communication analysis. Analyze the tone of the following text. Return ONLY a JSON object with "name" (one of: joy, anger, analytical, fear, confident, sadness, tentative) and "score" (decimal 0-1).'
      },
      {
        role: 'user',
        content: `Analyze the tone:\n\n${text}`
      }
    ], {
      response_format: { type: 'json_object' }
    })
    const parsed = JSON.parse(content)
    return {
      name: parsed.name || 'analytical',
      score: parsed.score ?? 0.5
    }
  },

  async analyzeResume (text) {
    const content = await call([
      {
        role: 'system',
        content: 'You are a resume parser. Extract structured information from the resume text. Return ONLY valid JSON with: name, email, phone, summary, skills (array), work (array of {company, position, startDate, endDate, summary}), education (array of {institution, degree, field, startDate, endDate}), certifications, languages.'
      },
      {
        role: 'user',
        content: `Parse this resume:\n\n${text}`
      }
    ], {
      response_format: { type: 'json_object' },
      temperature: 0.1
    })
    return JSON.parse(content)
  },

  async generateInterviewQuestions (jobTitle, skills, experience) {
    const content = await call([
      {
        role: 'system',
        content: 'You are a technical recruiter. Generate 5-7 relevant interview questions for a job candidate.'
      },
      {
        role: 'user',
        content: `Generate interview questions for: ${jobTitle}\nSkills: ${skills.join(', ')}\nExperience: ${experience}`
      }
    ], {
      temperature: 0.7
    })
    return content
  },

  async chatbotReply (message) {
    const content = await call([
      {
        role: 'system',
        content: 'You are the TalentMind recruitment platform assistant. Answer questions about the platform, job applications, and hiring process. Be concise, helpful, and friendly. If asked something you don\'t know, suggest contacting the team.'
      },
      {
        role: 'user',
        content: message
      }
    ], { temperature: 0.5, max_tokens: 300 })
    return content
  },

  async analyzeVideoTranscript (transcript) {
    const content = await call([
      {
        role: 'system',
        content: 'You are an interview coach. Analyze this video interview transcript. Return ONLY JSON with: confidence (0-1), clarity (0-1), enthusiasm (0-1), overall (0-100 score), and feedback (2-3 sentence constructive summary).'
      },
      {
        role: 'user',
        content: `Analyze this interview transcript:\n\n${transcript}`
      }
    ], {
      response_format: { type: 'json_object' }
    })
    return JSON.parse(content)
  },

  async checkBias (jobDescription) {
    const content = await call([
      {
        role: 'system',
        content: 'You are a DEI expert. Analyze the job description for biased or exclusionary language. Return ONLY JSON with: hasBias (bool), issues (array of {text, type, suggestion}), overallScore (0-100 where 100 is most inclusive).'
      },
      {
        role: 'user',
        content: `Check this job description for bias:\n\n${jobDescription}`
      }
    ], {
      response_format: { type: 'json_object' }
    })
    return JSON.parse(content)
  }
}
