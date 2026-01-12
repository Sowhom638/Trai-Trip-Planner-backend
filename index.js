// index.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const {connectDB} = require('./db/db.connect');
const ItineraryModel = require("./models/Itinerary");
const User = require('./models/User');

const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());
connectDB();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/generate-itinerary', async (req, res) => {
  try {
    const { location, noOfDays, userId } = req.body;

    if (!location || !noOfDays || !userId) {
      return res.status(400).json({ error: 'Missing location or noOfDays' });
    }


    const model = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });

    const prompt = `
Generate a travel plan for ${location} for ${noOfDays} days.
Return ONLY a valid JSON object with this exact structure:
{ "userId": "${userId}",
  "location": "${location}",
  "noOfDays": ${noOfDays},
  "itinerary": [
    {
      "day": 1,
      "places": [
        {
          "placeName": "string",
          "placeDetails": "string",
          "bestTimeToVisit": "string",
          "timeToTravelFromPrevious": "string"
        }
      ]
    }
  ]
}
Rules:
- Do NOT include any other text, markdown, or explanation.
- Do NOT add extra fields.
- Do NOT include image URLs, coordinates, or prices.
- Make it realistic and traveler-friendly.
`;


    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    let jsonResult;
    try {
      const cleanText = responseText
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();

      jsonResult = JSON.parse(cleanText);
    } catch (e) {
      console.error('JSON Parse Error:', responseText);
      return res.status(500).json({ 
        error: 'Failed to parse AI response as JSON',
        rawResponse: responseText 
      });
    }
const newItinerary = new ItineraryModel(jsonResult);
const savedItinerary = await newItinerary.save();

res.json(savedItinerary);
  } catch (error) {
    console.error('Backend Error:', error.message);
    res.status(500).json({ 
      error: 'Failed to generate itinerary',
      details: error.message 
    });
  }
});

app.post('/auth/google-login', async (req, res) => {
  const { email, name, picture } = req.body;

  try {
    let user = await User.findOne({ email });

    if (user) {
      user = await User.findByIdAndUpdate(
        user._id,
        { email, name, picture },
        { new: true }
      );
    } else {
      // Create new user
      user = new User({ email, name, picture });
      await user.save();
    }

    res.status(200).json({
      success: true,
      user: {
        name: user.name,
        email: user.email,
        picture: user.picture
      }
    });

  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get("/auth/users",async (req, res) => {
  try {
    const users = await User.find({}, "-__v"); // exclude __v
    return res.status(200).json({
      message: users.length > 0 ? "Users found" : "No users",
      users,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error fetching users",
    });
  }
})
app.get("/itineraries",async (req, res) => {
  try {
    const itineraries = await ItineraryModel.find({}, "-__v"); // exclude __v
    return res.status(200).json({
      message: itineraries.length > 0 ? "Itineraries found" : "No itineraries",
      itineraries,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error fetching itineraries",
    });
  }
})
app.get("/itineraries/:id",async (req, res) => {
  try {
    const itinerary = await ItineraryModel.findById(req.params.id); // exclude __v
    return res.status(200).json({
      message: itinerary ? "Itinerary found" : "No itinerary",
      itinerary,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error fetching itinerary",
    });
  }
})

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
});