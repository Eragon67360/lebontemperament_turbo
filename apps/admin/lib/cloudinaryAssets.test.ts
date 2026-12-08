// A row's Cloudinary file is deleted only when it sits where the screen
// uploads; otherwise it is kept, and the row's deletion goes on either way.
import assert from "node:assert/strict";
import {
  isAnniversaryPublicId,
  isProjectImagePublicId,
} from "../utils/uploads";
import { destroyUploadedAsset } from "./cloudinaryAssets";

const destroyed: [string, unknown][] = [];
const destroy = async (publicId: string, options: unknown) => {
  destroyed.push([publicId, options]);
};

const consoleWarn = console.warn;
const consoleError = console.error;
console.warn = () => {};
console.error = () => {};
try {
  assert.equal(
    await destroyUploadedAsset(
      "Site/anniversary/photos/a1b2c3",
      { resourceType: "image", isOwn: isAnniversaryPublicId },
      destroy,
    ),
    "deleted",
  );
  assert.equal(
    await destroyUploadedAsset(
      "Site/anniversary/audio/a1b2c3.mp3",
      { resourceType: "raw", isOwn: isAnniversaryPublicId },
      destroy,
    ),
    "deleted",
  );
  assert.deepEqual(destroyed, [
    ["Site/anniversary/photos/a1b2c3", { resource_type: "image" }],
    ["Site/anniversary/audio/a1b2c3.mp3", { resource_type: "raw" }],
  ]);

  // Another folder's file, a URL, nothing: kept, never sent to Cloudinary.
  destroyed.length = 0;
  for (const value of [
    "Site/home/concerts/voyage_operas",
    "Site/gallery/a1b2c3",
    "https://res.cloudinary.com/demo/image/upload/Site/concerts/x/a1b2c3",
  ]) {
    assert.equal(
      await destroyUploadedAsset(
        value,
        { resourceType: "image", isOwn: isProjectImagePublicId },
        destroy,
      ),
      "kept",
      value,
    );
  }
  for (const value of [null, undefined, ""]) {
    assert.equal(
      await destroyUploadedAsset(
        value,
        { resourceType: "image", isOwn: isProjectImagePublicId },
        destroy,
      ),
      "none",
    );
  }
  assert.deepEqual(destroyed, []);

  // A Cloudinary failure is reported, not thrown.
  assert.equal(
    await destroyUploadedAsset(
      "Site/concerts/noel/a1b2c3",
      { resourceType: "image", isOwn: isProjectImagePublicId },
      async () => {
        throw new Error("unavailable");
      },
    ),
    "failed",
  );
} finally {
  console.warn = consoleWarn;
  console.error = consoleError;
}

console.log("cloudinaryAssets.test.ts: ok");
