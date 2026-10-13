export function isImgBBFileKey(key: string): boolean {
    return key.startsWith('imgbb:');
}

export function isImgBBImageUrl(value: string): boolean {
    try {
        return new URL(value).hostname === 'i.ibb.co';
    } catch {
        return false;
    }
}

export function getS3ObjectKey(value: string, bucket: string, region: string): string | null {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
        return null;
    }

    if (!trimmedValue.startsWith('http://') && !trimmedValue.startsWith('https://')) {
        return trimmedValue.replace(/^\/+/, '');
    }

    try {
        const url = new URL(trimmedValue);
        const expectedHostname = `${bucket}.s3.${region}.amazonaws.com`;
        if (url.hostname !== expectedHostname) {
            return null;
        }
        return decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    } catch {
        return null;
    }
}
