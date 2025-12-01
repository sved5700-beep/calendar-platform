import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true },
  localName: { type: String, required: true },
  name: { type: String, required: true },
  countryCode: { type: String },
  types: [String],
});

const Holiday = mongoose.model('Holiday', holidaySchema);
export default Holiday;
