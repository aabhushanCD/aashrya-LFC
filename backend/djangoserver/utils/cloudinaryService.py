# utils/cloudinary_service.py

import cloudinary.uploader
import cloudinary
from urllib.parse import urlparse

def upload_file(
    file,
    folder: str,
    resource_type: str = "image",
    public_id: str = None,
    overwrite: bool = True
):
    """
    Upload file to Cloudinary
    resource_type: image | video | raw
    """
    options = {
        "folder": folder,
        "resource_type": resource_type,
        "overwrite": overwrite,
    }

    if public_id:
        options["public_id"] = public_id

    result = cloudinary.uploader.upload(file, **options)

    return {
        "url": result.get("secure_url"),
        "public_id": result.get("public_id"),
        "resource_type": result.get("resource_type")
    }


def delete_file(public_id: str, resource_type: str = "image"):
    """
    Delete file from Cloudinary
    """
    result = cloudinary.uploader.destroy(
        public_id,
        resource_type=resource_type
    )
    return result


def extract_public_id(url: str):
    """
    Extract public_id from Cloudinary URL
    """
    if not url:
        return None

    parsed_url = urlparse(url)
    path = parsed_url.path  # /v123/documents/file.pdf
    parts = path.split('/')

    # remove version (v123)
    if parts[-2].startswith('v'):
        public_id = "/".join(parts[-3:]).split('.')[0]
    else:
        public_id = "/".join(parts[-2:]).split('.')[0]

    return public_id
