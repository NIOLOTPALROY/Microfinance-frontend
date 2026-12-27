import axios from 'axios'
import apiClient from '../../../services/apiClient'

export type UploadProgress = 'preparing' | number
export type UploadReporter = (progress: UploadProgress) => void

export class MemberUploadError extends Error {
    readonly field: string

    constructor(field: string, message: string) {
        super(message)
        this.field = field
    }
}

type UploadTicket = {
    method: 'POST'
    file_field: 'file'
    key: string
    url: string
    fields: Record<string, string>
}

async function compressImage(file: File, photo: boolean): Promise<File> {
    if (file.size <= 500 * 1024 || !file.type.startsWith('image/')) return file
    const image = new Image()
    const url = URL.createObjectURL(file)
    try {
        image.src = url
        await image.decode()
        const edge = photo ? 1440 : 2200
        const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
        const context = canvas.getContext('2d')
        if (!context) return file
        context.fillStyle = '#fff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const blob = await new Promise<Blob | null>(resolve =>
            canvas.toBlob(resolve, 'image/jpeg', photo ? 0.82 : 0.89),
        )
        if (!blob?.size || blob.size >= file.size || blob.type !== 'image/jpeg') return file
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: blob.type })
    } catch {
        return file
    } finally {
        URL.revokeObjectURL(url)
    }
}

export async function uploadMemberFiles(form: FormData, report: UploadReporter) {
    const items: { field: string; file: File }[] = []
    // Decode one image at a time to limit peak memory on phones.
    for (const field of ['photograph', 'idProof', 'panCard', 'aadhaarCard']) {
        const file = form.get(field)
        if (!(file instanceof File) || !file.size) continue
        if (!items.length) report('preparing')
        items.push({ field, file: await compressImage(file, field === 'photograph') })
    }
    const keys = new Map<string, string>()
    if (!items.length) return keys

    const total = items.reduce((sum, item) => sum + item.file.size, 0)
    const sent = items.map(() => 0)
    const update = (index: number, fraction: number) => {
        if (sent[index] === items[index].file.size) return
        sent[index] = Math.max(sent[index], fraction * items[index].file.size)
        const loaded = sent.reduce((sum, bytes) => sum + bytes, 0)
        report(Math.min(99, Math.floor(100 * loaded / total)))
    }
    report(0)
    // Sign the final MIME types and sizes before transferring any files.
    const tickets = await Promise.all(items.map(async ({ field, file }) => {
        try {
            const { data } = await apiClient.post<UploadTicket>('/members/files/upload', {
                category: field === 'photograph' ? 'image' : 'document',
                content_type: file.type,
                content_length: file.size,
            })
            return data
        } catch (error) {
            const data = axios.isAxiosError(error) ? error.response?.data : undefined
            throw new MemberUploadError(field, data?.message || data?.error || 'Could not prepare this upload. Please try again.')
        }
    }))

    const results = await Promise.allSettled(items.map(async ({ field, file }, index) => {
        const ticket = tickets[index]
        const body = new FormData()
        for (const [name, value] of Object.entries(ticket.fields)) body.append(name, value)
        body.append(ticket.file_field, file)
        // Use a separate request so dashboard authorization headers never go to storage.
        await axios.request({
            method: ticket.method,
            url: ticket.url,
            data: body,
            timeout: 180_000,
            onUploadProgress: event => {
                if (event.total) update(index, event.loaded / event.total)
            },
        })
        update(index, 1)
        keys.set(field, ticket.key)
    }))
    const failed = results.findIndex(result => result.status === 'rejected')
    if (failed !== -1) {
        throw new MemberUploadError(items[failed].field, 'File upload failed. Check your connection and try again.')
    }
    report(100)
    return keys
}
