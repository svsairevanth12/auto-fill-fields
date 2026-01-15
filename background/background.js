// UniApply AI - Background Service Worker
// Handles Gemini API calls for document processing and form field matching

// Handle extension icon click - toggle sidebar
chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
  } catch (e) {
    // Content script not loaded, inject it
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['content/sidebar.css']
      });
      setTimeout(async () => {
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
        } catch (err) {
          console.log('Could not toggle sidebar:', err);
        }
      }, 200);
    } catch (injectError) {
      console.log('Cannot inject into this page:', injectError);
    }
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'processWithGemini') {
    processWithGemini(request.data, request.apiKey)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async
  }

  if (request.action === 'matchFieldsWithGemini') {
    matchFieldsWithGemini(request.fields, request.userData, request.apiKey)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'testApiKey') {
    testApiKey(request.apiKey)
      .then(result => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Test if API key is valid
async function testApiKey(apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Reply with just: OK' }] }]
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Invalid API key');
  }
  
  return true;
}

// Process documents with Gemini AI
async function processWithGemini(documents, apiKey) {
  const extractedData = {};

  for (const doc of documents) {
    try {
      const result = await callGeminiExtract(doc, apiKey);
      Object.assign(extractedData, result);
    } catch (e) {
      console.error('Error processing document:', doc.name, e);
    }
  }

  return extractedData;
}

// Extract data from document using Gemini
async function callGeminiExtract(document, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const systemPrompt = `You are UniApply AI, an expert document analyzer specialized in extracting information from student documents for university applications abroad.

Your task: Analyze the uploaded document and extract ALL relevant personal, academic, and test score information.

EXTRACTION RULES:
1. Extract EXACT values as they appear - do not modify or guess
2. For dates, convert to YYYY-MM-DD format when possible
3. For test scores, extract individual section scores if available
4. For GPA, note the scale (e.g., "3.8/4.0" or "8.5/10")
5. Extract both current and permanent addresses if different
6. Look for parent/guardian information
7. Extract any ID numbers, passport details, visa information
8. Look for extracurricular activities, achievements, work experience

Return a JSON object with these fields (use null for fields not found in the document):

{
  "firstName": "",
  "lastName": "",
  "fullName": "",
  "middleName": "",
  "email": "",
  "phone": "",
  "mobile": "",
  "alternateEmail": "",
  "dateOfBirth": "",
  "gender": "",
  "maritalStatus": "",
  "nationality": "",
  "citizenship": "",
  "countryOfBirth": "",
  "cityOfBirth": "",
  "nativeLanguage": "",
  "passportNumber": "",
  "passportIssueDate": "",
  "passportExpiryDate": "",
  "passportIssueCountry": "",
  "visaStatus": "",
  "socialSecurityNumber": "",
  
  "currentAddress": "",
  "currentStreet": "",
  "currentApartment": "",
  "currentCity": "",
  "currentState": "",
  "currentCountry": "",
  "currentZipCode": "",
  
  "permanentAddress": "",
  "permanentStreet": "",
  "permanentCity": "",
  "permanentState": "",
  "permanentCountry": "",
  "permanentZipCode": "",
  
  "fatherName": "",
  "fatherOccupation": "",
  "fatherEmployer": "",
  "fatherPhone": "",
  "fatherEmail": "",
  "fatherEducation": "",
  
  "motherName": "",
  "motherOccupation": "",
  "motherEmployer": "",
  "motherPhone": "",
  "motherEmail": "",
  "motherEducation": "",
  
  "emergencyContactName": "",
  "emergencyContactPhone": "",
  "emergencyContactRelation": "",
  "emergencyContactEmail": "",
  
  "highSchoolName": "",
  "highSchoolCity": "",
  "highSchoolState": "",
  "highSchoolCountry": "",
  "highSchoolGradYear": "",
  "highSchoolGPA": "",
  "highSchoolPercentage": "",
  "highSchoolBoard": "",
  
  "undergraduateUniversity": "",
  "undergraduateDegree": "",
  "undergraduateMajor": "",
  "undergraduateMinor": "",
  "undergraduateCity": "",
  "undergraduateCountry": "",
  "undergraduateGPA": "",
  "undergraduatePercentage": "",
  "undergraduateStartDate": "",
  "undergraduateGradDate": "",
  "undergraduateGradYear": "",
  
  "graduateUniversity": "",
  "graduateDegree": "",
  "graduateMajor": "",
  "graduateGPA": "",
  "graduateGradYear": "",
  
  "greTotal": "",
  "greVerbal": "",
  "greQuantitative": "",
  "greAWA": "",
  "greTestDate": "",
  "greRegistrationNumber": "",
  
  "toeflTotal": "",
  "toeflReading": "",
  "toeflListening": "",
  "toeflSpeaking": "",
  "toeflWriting": "",
  "toeflTestDate": "",
  "toeflRegistrationNumber": "",
  
  "ieltsOverall": "",
  "ieltsReading": "",
  "ieltsListening": "",
  "ieltsSpeaking": "",
  "ieltsWriting": "",
  "ieltsTestDate": "",
  "ieltsTRFNumber": "",
  
  "satTotal": "",
  "satMath": "",
  "satReadingWriting": "",
  "satEssay": "",
  "satTestDate": "",
  
  "gmatTotal": "",
  "gmatVerbal": "",
  "gmatQuantitative": "",
  "gmatAWA": "",
  "gmatIR": "",
  "gmatTestDate": "",
  
  "actComposite": "",
  "actEnglish": "",
  "actMath": "",
  "actReading": "",
  "actScience": "",
  "actTestDate": "",
  
  "duolingoScore": "",
  "duolingoTestDate": "",
  "pteScore": "",
  "pteTestDate": "",
  
  "currentEmployer": "",
  "currentJobTitle": "",
  "currentJobStartDate": "",
  "workExperienceYears": "",
  "workExperienceMonths": "",
  
  "skills": "",
  "programmingLanguages": "",
  "languages": "",
  "achievements": "",
  "awards": "",
  "publications": "",
  "extracurriculars": "",
  "volunteerWork": "",
  "researchExperience": "",
  
  "linkedIn": "",
  "github": "",
  "portfolio": "",
  "personalWebsite": ""
}

IMPORTANT:
- Return ONLY the JSON object, no explanations or markdown
- Use null for any field not found in the document
- Be thorough - university applications need complete information
- Extract ALL information you can find, even if not in the template above`;

  let parts = [];

  if (document.type.startsWith('image/') || document.type === 'application/pdf') {
    parts = [
      { text: systemPrompt },
      {
        inlineData: {
          mimeType: document.type,
          data: document.content
        }
      }
    ];
  } else {
    // Text-based documents - decode base64
    let textContent = '';
    try {
      textContent = atob(document.content);
    } catch (e) {
      textContent = document.content;
    }
    parts = [{ text: systemPrompt + "\n\n--- DOCUMENT CONTENT ---\n\n" + textContent }];
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { 
        temperature: 0.1, 
        maxOutputTokens: 8192 
      }
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Gemini API error');
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

  try {
    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      // Filter out null/empty values
      return Object.fromEntries(
        Object.entries(parsed).filter(([_, v]) => v && v !== 'null' && v !== '' && v !== null)
      );
    }
  } catch (e) {
    console.error('Failed to parse Gemini response:', e, text);
  }

  return {};
}

// Match form fields with user data using Gemini
async function matchFieldsWithGemini(fields, userData, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const systemPrompt = `You are UniApply AI, an expert at matching user data to university application form fields.

Your task: Match the detected form fields to the user's extracted data.

MATCHING RULES:
1. Match based on semantic meaning, not just exact text
2. Common field name patterns:
   - "fname", "first_name", "firstName", "given_name" → firstName
   - "lname", "last_name", "lastName", "family_name", "surname" → lastName
   - "dob", "birth_date", "dateOfBirth", "birthday" → dateOfBirth
   - "tel", "phone", "mobile", "cell" → phone or mobile
   - "addr", "address", "street" → address fields
   - "gre_v", "verbal" → greVerbal
   - "gre_q", "quant" → greQuantitative
   - "toefl_total", "toefl_score" → toeflTotal
3. Consider the field's label, placeholder, name, id, and surrounding context
4. For dropdown/select fields, match the value to available options
5. Only include matches you're confident about (>60% confidence)

FORM FIELDS TO MATCH:
${JSON.stringify(fields, null, 2)}

USER'S DATA:
${JSON.stringify(userData, null, 2)}

Return a JSON array of matches:
[
  {
    "fieldSelector": "CSS selector to find this field",
    "value": "exact value from user data to fill",
    "confidence": 0.0-1.0
  }
]

IMPORTANT:
- Return ONLY the JSON array, no explanations
- Use the exact fieldSelector from the form fields
- Use exact values from user data
- For date fields, try to match the expected format
- For select/dropdown, match to option values when possible
- Skip fields where you're not confident about the match`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: systemPrompt }] }],
      generationConfig: { 
        temperature: 0.1, 
        maxOutputTokens: 4096 
      }
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Gemini API error');
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';

  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const matches = JSON.parse(jsonMatch[0]);
      // Filter to only high confidence matches
      return matches.filter(m => m.confidence >= 0.6);
    }
  } catch (e) {
    console.error('Failed to parse matching response:', e, text);
  }

  return [];
}
