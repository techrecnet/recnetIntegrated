import axios from "axios";
import { appConfig } from "../../../config/app.config";
import { store } from "../../../app/store";

export const uploadService = {
  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const token = store.getState().auth.token;

    const { data } = await axios.post(appConfig.uploadUrl, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });

    return data.url as string;
  }
};
