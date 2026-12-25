import { defineLoader } from "../../../plugins/build-data";
import { getAllPostMeta } from ".";
import type { PostMeta } from "./schema";

declare const data: PostMeta[];
export { data };

export default defineLoader({ load: getAllPostMeta });
