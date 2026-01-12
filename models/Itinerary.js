// models/Itinerary.js

const mongoose = require('mongoose');

const itinerarySchema = new mongoose.Schema({
  userId:{
    type: mongoose.Schema.Types.ObjectId,
    ref: "AuthenticatedUser",
    required: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  noOfDays: {
    type: Number,
    required: true,
    min: 1,
    max: 30
  },
  itinerary: [{
    day: {
      type: Number,
      required: true,
      min: 1
    },
    places: [{
      placeName: {
        type: String,
        required: true,
        trim: true
      },
      bestTimeToVisit: {
        type: String,
        required: true,
        trim: true
      },
      placeDetails: {
        type: String,
        required: true,
        trim: true
      },
      timeToTravelFromPrevious: {
        type: String,
        required: true,
        trim: true
      }
    }]
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Optional indexes
itinerarySchema.index({ location: 1 });
itinerarySchema.index({ createdAt: -1 });

module.exports = mongoose.model('AITripItinerary', itinerarySchema);