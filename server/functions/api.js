import serverless from "serverless-http";
import app from "../app.js";

const handle = serverless(app);

export const handler = async (event, context) => {
    // Reuse the warm MongoDB connection between invocations.
    context.callbackWaitsForEmptyEventLoop = false;
    return handle(event, context);
};
