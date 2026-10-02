import axios from "axios";
import { lookInSession } from "./Session";

// Gets a signed S3 upload URL from the API (login required), then uploads the
// image straight to S3. Returns the public image URL, or null on failure.
export const uploadImage = async (img) => {
    let imgUrl = null;
    const token = JSON.parse(lookInSession("user") || "{}").access_token;

    await axios
        .get(import.meta.env.VITE_HOST + "/get-upload-url", { headers: { Authorization: `Bearer ${token}` } })
        .then(async ({ data: { uploadURL } }) => {
            await axios({
                method: "PUT",
                url: uploadURL,
                // Must match the content type the URL was signed for.
                headers: { "Content-Type": "image/jpeg" },
                data: img
            }).then(() => {
                imgUrl = uploadURL.split("?")[0];
            });
        });

    return imgUrl;
};
