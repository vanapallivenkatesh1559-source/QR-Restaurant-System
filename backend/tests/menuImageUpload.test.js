const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const test = require("node:test");

const menuController = require("../controllers/menuController");

const uploadDirectory = path.join(
  __dirname,
  "..",
  "uploads",
  "menu-items"
);

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("uploads an image and returns its public URL", async () => {
  const image = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x01, 0x02, 0x03,
  ]);
  const response = createResponse();

  await menuController.uploadMenuImage(
    {
      body: {
        imageData: `data:image/png;base64,${image.toString("base64")}`,
      },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.match(response.body.image, /^\/uploads\/menu-items\/[a-f0-9]{32}\.png$/);

  const filePath = path.join(
    uploadDirectory,
    path.basename(response.body.image)
  );

  try {
    assert.deepEqual(await fs.readFile(filePath), image);
  } finally {
    await fs.rm(filePath, { force: true });
  }
});

test("rejects data that does not match its declared image type", async () => {
  const response = createResponse();

  await menuController.uploadMenuImage(
    {
      body: {
        imageData: `data:image/png;base64,${Buffer.from("not an image").toString("base64")}`,
      },
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.success, false);
});

test("rejects images larger than 5 MB", async () => {
  const image = Buffer.alloc(5 * 1024 * 1024 + 1);
  image.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const response = createResponse();

  await menuController.uploadMenuImage(
    {
      body: {
        imageData: `data:image/png;base64,${image.toString("base64")}`,
      },
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.success, false);
});
