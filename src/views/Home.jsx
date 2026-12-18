import Eitri from 'eitri-bifrost'
import { App, Awin, Vtex } from 'eitri-shopping-vtex-shared'
import { deeplinkActionsExecutor } from '../services/NotificationDeepLinkService'
import { resolveDeeplinkPath } from '../services/DeeplinkResolver'
import { resolveUriDeeplinkScheme } from '../services/UriDeeplinkSchemeResolver'
import { closeEitriApp } from '@/services/NavigationService'
import { normalizeUrl } from '@/services/UtilService'
import { isMmpLink } from '@/services/MmpLinkService'

export default function Home(props) {
	useEffect(() => {
		startHome()
	}, [])

	const startHome = async () => {
		await loadConfigs()
		await resolveContent()
	}

	const loadConfigs = async () => {
		try {
			await App.tryAutoConfigure({ verbose: false })
		} catch (error) {
			console.error('Erro ao buscar configurações', error)
		}
	}

	const resolveContent = async () => {
		try {
			const startParams = await Eitri.getInitializationInfos()
			if (!startParams) {
				closeEitriApp()
				return
			}

			await processStartParams(startParams)
		} catch (error) {
			console.error('Erro ao resolver parâmetros de inicialização:', error)
			closeEitriApp()
		}
	}

	async function resolveDeeplinkUtmParams(startParams) {
		const utmParams = Object.fromEntries(Object.entries(startParams).filter(([key]) => key.includes('utm')))
		await saveUtmParams(utmParams)
	}

	function processParams(input) {
		const { action, value, title, utm, ...others } = input

		// Concatena os outros parâmetros com &
		const additionalParams = Object.entries(others)
			.map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
			.join('&')

		const finalValue = additionalParams ? `${value}&${additionalParams}` : value

		return {
			...(action && { action }),
			value: finalValue,
			...(utm && { utm }),
			...(title && { title })
		}
	}

	const processStartParams = async startParams => {
		try {
			const { action, value, title, deeplinkData } = startParams
			let { deeplink } = startParams

			if (!deeplink && deeplinkData?.deep_link_value) deeplink = `${deeplinkData.deep_link_value}`

			if (deeplink) {
				const queryIndex = deeplink.indexOf('?')
				if (queryIndex > -1) {
					try {
						const adjFallback = new URLSearchParams(deeplink.slice(queryIndex + 1)).get('adj_fallback')
						if (adjFallback) deeplink = adjFallback
					} catch (e) {
						console.error('Erro ao ler adj_fallback do deeplink', e)
					}
				}

				// sem isso a URL curta seguiria o pipeline http e abriria um catálogo com o host do MMP como categoria
				if (isMmpLink(deeplink)) {
					closeEitriApp()
					return
				}

				if (deeplink.startsWith('http') || deeplink.startsWith('www')) {
					await resolveDeeplinkStartParams(deeplink)
					return
				} else {
					const queryParams = deeplink.split('?')[1]
					if (queryParams) {
						await resolveUtmParams(queryParams)
						await resolveAwinClick(queryParams)
					}
					await resolveUriDeeplinkScheme(deeplink)
					return
				}
			}

			if (action && value) {
				await resolveDeeplinkUtmParams(startParams)

				let processedParameters = processParams(startParams)

				deeplinkActionsExecutor({
					action: processedParameters.action,
					value: processedParameters.value,
					title: processedParameters.title || ''
				})
			}

			closeEitriApp()
		} catch (error) {
			console.error('Erro ao processar os parametros de inicializacao', error)
			closeEitriApp()
		}
	}

	const resolveDeeplinkStartParams = async deeplink => {

		if (/\.go\.link/i.test(deeplink)) {
			const remoteConfig = await Eitri.environment.getRemoteConfigs()
			const host = remoteConfig?.providerInfo?.host || remoteConfig?.providerInfo?.domain
			if (host) {
				deeplink = normalizeUrl(deeplink, host)
			}
		}
		
		const [, queryParams] = deeplink?.split('?')

		try {
			await resolveUtmParams(queryParams)
		} catch (e) {
			console.error('Erro ao salvar os parâmetros UTM', e)
		}

		await resolveAwinClick(queryParams)

		resolveDeeplinkPath(deeplink)
	}

	const resolveUtmParams = async queryParams => {
		if (!queryParams) return
		const paramsArray = queryParams.split('&')
		const paramsObject = {}
		paramsArray?.forEach(param => {
			const [key, value] = param.split('=')
			if (key.startsWith('utm')) {
				paramsObject[key] = value
			}
		})

		await saveUtmParams(paramsObject)
	}

	// o awc da Awin é lido do link por conta própria e guardado pelo shared, valendo pelas horas de awin.expirationTime; o utm_source vai junto só como canal da conversão (ch), sem mexer nas UTMs em si
	const resolveAwinClick = async queryParams => {
		if (!queryParams) return
		try {
			const params = new URLSearchParams(queryParams)
			const awc = params.get('awc')
			if (awc) await Awin.saveClickId(awc, params.get('utm_source'))
		} catch (e) {
			console.error('Erro ao ler o awc da Awin', e)
		}
	}

	const saveUtmParams = async params => {
		return Vtex.customer.saveUtmParams(params)
	}

	return (
		<Page>
            <Text>...</Text>
		</Page>
	)
}
