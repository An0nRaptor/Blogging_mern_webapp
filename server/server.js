// Local development server. In production the same app runs as a Netlify
// Function (see netlify/functions/api.js).
import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Listening on port " + PORT));
