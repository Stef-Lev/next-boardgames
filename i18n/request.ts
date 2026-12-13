import { getRequestConfig } from "next-intl/server";
import { defaultLocale, messages } from "./messages";

export default getRequestConfig(() => ({ locale: defaultLocale, messages }));
