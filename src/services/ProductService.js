import Eitri from 'eitri-bifrost'
import { App, Vtex } from 'eitri-shopping-vtex-shared'

export const getProductBySlug = async slug => {
	return await Vtex.catalog.getProductBySlug(slug)
}

export const getProductById = async id => {
	return await Vtex.catalog.getProductById(id)
}

export const getPageType = async path => {
	const host = App?.configs?.providerInfo?.host || App?.configs?.providerInfo?.domain
	if (typeof host !== 'string' || !host || typeof path !== 'string' || !path) return null

	const origin = `https://${host.replace(/^https?:\/\//, '').replace(/\/$/, '')}`
	const response = await Eitri.http.get(`${origin}/api/catalog_system/pub/portal/pagetype/${path.replace(/^\//, '')}`)
	const pageType = response?.data?.pageType
	return typeof pageType === 'string' ? pageType : null
}
