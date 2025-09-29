const Thumbnail = require("../models/thumbnail.js");
const path = require("path");
const fs = require("fs");
const { pipeline } = require("stream");
const util = require("util");

const pipelineAsync = util.promisify(pipeline);

// Create a thumbnail
exports.createThumbnail = async (request, reply) => {
  try {
    const parts = request.parts(); // correct API is .parts(), not .part()
    let fields = {};
    let filename;

    for await (const part of parts) {
      if (part.file) {
        filename = `${Date.now()}-${part.filename}`;
        const saveTo = path.join(
          __dirname,
          "..",
          "uploads",
          "thumbnails",
          filename
        );
        await pipelineAsync(part.file, fs.createWriteStream(saveTo));
      } else {
        fields[part.fieldname] = part.value;
      }
    }

    const thumbnail = new Thumbnail({
      user: request.user.id,
      videoName: fields.videoName,
      version: fields.version,
      image: `/uploads/thumbnails/${filename}`,
      paid: fields.paid === "true",
    });

    await thumbnail.save();
    reply.code(201).send(thumbnail);
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to create thumbnail" });
  }
};

// Get all thumbnails for a user
exports.getThumbnails = async (request, reply) => {
  try {
    const thumbnails = await Thumbnail.find({ user: request.user.id });
    reply.send(thumbnails);
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to fetch thumbnails" });
  }
};

// Get a single thumbnail by ID
exports.getThumbnail = async (request, reply) => {
  try {
    const thumbnail = await Thumbnail.findOne({
      _id: request.params.id,
      user: request.user.id,
    });

    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }

    reply.send(thumbnail);
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to fetch thumbnail" });
  }
};

// Update a thumbnail
exports.updateThumbnail = async (request, reply) => {
  try {
    const updateData = request.body;
    const thumbnail = await Thumbnail.findOneAndUpdate(
      { _id: request.params.id, user: request.user.id },
      updateData,
      { new: true }
    );

    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }

    reply.send(thumbnail);
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to update thumbnail" });
  }
};

// Delete a single thumbnail
exports.deleteThumbnail = async (request, reply) => {
  try {
    const thumbnail = await Thumbnail.findOneAndDelete({
      _id: request.params.id,
      user: request.user.id,
    });

    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }

    const filepath = path.join(
      __dirname,
      "..",
      "uploads",
      "thumbnails",
      path.basename(thumbnail.image)
    );
    fs.unlink(filepath, (err) => {
      if (err) request.log.error(err);
    });

    reply.send({ message: "Thumbnail deleted" });
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to delete thumbnail" });
  }
};

// Delete all thumbnails for a user
exports.deleteAllThumbnails = async (request, reply) => {
  try {
    const thumbnails = await Thumbnail.find({ user: request.user.id });

    await Thumbnail.deleteMany({ user: request.user.id });

    for (const t of thumbnails) {
      const filepath = path.join(
        __dirname,
        "..",
        "uploads",
        "thumbnails",
        path.basename(t.image)
      );
      fs.unlink(filepath, (err) => {
        if (err) request.log.error(err);
      });
    }

    reply.send({ message: "All thumbnails deleted" });
  } catch (err) {
    request.log.error(err);
    reply.status(500).send({ error: "Failed to delete all thumbnails" });
  }
};
