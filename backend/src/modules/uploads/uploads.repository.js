export function createFileAsset(
  db,
  { objectKey, url, fileName, mimeType, fileSize, uploadedBy }
) {
  const result = db
    .prepare(
      `
        INSERT INTO file_asset (
          storage_provider,
          bucket,
          object_key,
          url,
          file_name,
          mime_type,
          file_size,
          status,
          uploaded_by
        ) VALUES ('local', 'default', ?, ?, ?, ?, ?, 'uploaded', ?)
      `
    )
    .run(objectKey, url, fileName, mimeType, fileSize, uploadedBy);

  return {
    id: Number(result.lastInsertRowid),
    objectKey,
    url,
    fileName,
    mimeType,
    fileSize,
    uploadedBy
  };
}
