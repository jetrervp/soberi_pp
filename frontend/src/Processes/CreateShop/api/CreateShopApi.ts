import type { CheckoutStore } from "../../Orders/OrdersApi"
import { instance } from "../../../App/AppApi"
import type { Block, Category, Product, Shop, ShopSettings, ShopSummary, StorefrontTemplate } from "../model/CreateShopTypes"

function serializeBlocks(blocks: Block[] | null) {
    return blocks?.map(({ id, kind, title, text, color, productKeys, span, font, photoId, photoCover, phone, telegram, vk, whatsapp, max,
        imageMode, shade, bgMode, bgEnd, bgAngle, bgPhotoId, categoryId }) =>
        ({ id, kind, title, text, color, productKeys, span, font, photoId, photoCover, phone, telegram, vk, whatsapp, max,
        imageMode, shade, bgMode, bgEnd, bgAngle, bgPhotoId, categoryId })) ?? null
}

function serializeProducts(products: Product[]) {
    return products.map(({ key, name, description, price, stock, sizes, photoId, categoryId }) =>
        ({ key, name, description, price, stock, sizes, photoId, categoryId }))
}

export function getPublicStore(id: string) {
    return instance.get<Pick<Shop, "name" | "description" | "logo" | "blocks" | "products"> & CheckoutStore>(`/stores/public/${encodeURIComponent(id)}`)
}

export function shopApi(token: string | null) {
    const config = { headers: { Authorization: `Bearer ${token}` } }
    return {
        list: () => instance.get<ShopSummary[]>("/stores/my", config),
        get: (id: string, signal?: AbortSignal) => instance.get<Shop>(`/store-editor/${encodeURIComponent(id)}`, { ...config, signal }),
        revision: (id: string, signal: AbortSignal) =>
            instance.get<{ revision: number }>(`/store-editor/${encodeURIComponent(id)}/revision`, { ...config, signal }),
        remove: (id: string) => instance.delete(`/stores/${id}`, config),
        create: (key: string, { name, description }: Shop) =>
            instance.post<Shop>("/store-editor", { key, name, description }, config),
        save: (shop: Shop, step: number) => instance.put<{ revision: number }>(`/store-editor/${shop.id}`, {
            revision: shop.revision, step, name: shop.name, description: shop.description,
            products: serializeProducts(shop.products),
            blocks: serializeBlocks(shop.blocks), origin: shop.origin, destinationCities: shop.destinationCities,
            payment: shop.payment, paymentUrl: shop.paymentUrl,
        }, config),
        templates: (signal: AbortSignal) => instance.get<StorefrontTemplate[]>("/store-editor", { ...config, signal }),
        applyTemplate: ({ id, revision }: Shop, sourceId: string) =>
            instance.post<Pick<Shop, "blocks" | "revision">>(`/store-editor/${id}/template`, { revision, sourceId }, config),
        saveSettings: (id: string, revision: number, { name, description, logoPhotoId }: ShopSettings) =>
            instance.put<Pick<Shop, "revision" | "name" | "description">>(`/store-editor/${id}`, {
                revision, name, description, logoPhotoId,
            }, config),
        saveProducts: (shop: Shop) => instance.put<{ revision: number }>(`/store-editor/${shop.id}`, {
            revision: shop.revision, products: serializeProducts(shop.products),
        }, config),
        saveEditor: (shop: Shop) => instance.put<{ revision: number }>(`/store-editor/${shop.id}`, {
            revision: shop.revision, blocks: serializeBlocks(shop.blocks),
        }, config),
        publish: ({ id, revision }: Shop) =>
            instance.post<{ revision: number }>(`/store-editor/${id}/publish`, { revision }, config),
        createCategory: (name: string) =>
            instance.post<Category>("/goods/categories", { name }, config),
        upload: (id: string, file: File) => {
            const body = new FormData()
            body.append("photo", file)
            return instance.post<Pick<Product, "photoId" | "photo">>(`/store-editor/${id}/photo`, body, config)
        },
        complete: (shop: Shop) => instance.post<Pick<Shop, "revision" | "status">>(`/store-editor/${shop.id}/complete`, { revision: shop.revision }, config),
    }
}
