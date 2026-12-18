import { App } from 'eitri-shopping-vtex-shared'

const DEFAULT_LINK_DOMAIN = 'eitri.tech'

// O app nativo resolve os links do MMP e entrega o destino pelo scheme (scla://<path>).
// A URL curta só chega aqui quando o MMP não resolveu (código desativado, sem conexão).
export const isMmpLink = deeplink => {
	if (typeof deeplink !== 'string' || !/^(https?:\/\/|www\.)/i.test(deeplink)) return false
	try {
		const { hostname } = new URL(/^https?:\/\//i.test(deeplink) ? deeplink : `https://${deeplink}`)
		const configured = App?.configs?.mmp?.linkDomain
		const linkDomain = (typeof configured === 'string' && configured ? configured : DEFAULT_LINK_DOMAIN).toLowerCase()
		const host = hostname.toLowerCase()
		return host === linkDomain || host.endsWith(`.${linkDomain}`)
	} catch (e) {
		return false
	}
}
