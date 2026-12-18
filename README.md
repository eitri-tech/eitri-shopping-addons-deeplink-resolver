# Eitri Shopping Addons
[Eitri Shopping Addons](https://github.com/eitri-tech/eitri-shopping-addons) são uma maneira rápida de integrar provedores de serviços e novos recursos e funcionalidades em aplicativos Eitri. Você precisa apenas configurar seus Eitri-apps para utilizarem os add-ons selecionados.

## Deeplink Resolver
O Eitri Deeplink Resolver é um addon plug-n-play para aplicações do Eitri App Shopping.

Com ele você pode dar ao seu app a capacidade de interpretar e direcionar para a página correta do app a grande maioria dos deeplinks padrão de e-commerce como deeplinks de páginas de categoria, produto, coleções, favoritos, minha conta e muito mais.

Alem disso, você pode configurar regras e caminhos personalizados para seus deeplinks a partir da configuração remota de sua aplicação ou, para lojas Vtex, [pelo CMS](#personalizando-deeplinks-pelo-cms-vtex).

Se preferir você pode tambem criar uma cópia do Deeplink Resolver em sua aplicação para personalizar ainda mais os comportamentos usando nosso template.

### Deeplinks suportados (Vtex)
Para saber mais sobre os deeplinks suportados acesse nossa [documentação sobre deeplinks](https://docs.eitri.tech/pt/eitri-shopping/deeplinks/).

### Ativando o Deeplink Resolver padrão (Para Vtex)

Para ativar o deeplink resolver com os comportamentos padrão, siga os seguintes passos:

1. Acesse o [Console Eitri](https://console.eitri.tech/) e vá em `Aplicativos`
2. Selecione o aplicativo no qual deseja configurar o Deeplink Resolver e em seguida acesse `Seus ambientes`
3. Clique em `Configurar` no ambiente desejado e procure a sessão `Configurações customizadas` para edita-las
4. Clique em `Editar configurações` e altere com cuidado o JSON apresentado para incluir as informações descritas nas proximas sessões (`deeplinkResolver` e, caso necessário, `deeplinks`).
5. Solicite à equipe Eitri a ativação do Deeplink Resolver para o seu app (Não é necessário caso você crie [seu próprio deeplink resolver](#criando-seu-próprio-deeplink-resolver))

> [!IMPORTANT]
> Ao alterar as configurações remotas de um ambiente, esteja atento à sintaxe do JSON pois o efeito das alterações é imediato e você pode quebrar seu app caso formule mal o JSON.

#### deeplinkResolver

Inclua em qualquer parte da raiz do JSON o `deeplinkResolver` com o slug de nosso Eitri-app para ativar o suporte ao processamento de deeplinks.

Esta entrada define qual será o Eitri-app responsável por processar seus deeplinks. Recomendamos que você use um alias "deeplink-resolver" e atribua este alias ao eitriapp que preferir.

```json
    "deeplinkResolver": {
        "slug": "deeplink-resolver"
    }
```

#### awin

A Awin identifica o clique no link do afiliado pelo parâmetro `awc` da URL (ex.: `https://sualoja.com.br/mulher?utm_source=awin&awc=70965_1794922847_71782e...`).

Inclua em qualquer parte da raiz do JSON a entrada `awin` para ativar o suporte:

```json
    "awin": {
        "enabled": true,
        "merchantId": "70965",
        "expirationTime": "6"
    }
```

| Campo        | Tipo    | Descrição                                                                                              |
| ------------ | ------- | -------------------------------------------------------------------------------------------------------- |
| `enabled`    | boolean | Liga a captura do `awc` e o registro da conversão. Sem esta flag o parâmetro é ignorado e o link se comporta como qualquer outro. |
| `merchantId` | string  | Id do advertiser na Awin, usado ao registrar a conversão.                                                 |
| `expirationTime` | string | Quantas horas o `awc` fica ativo e conta na compra, a partir do clique (ex.: `"6"`). Ausente ou inválido, vale 6 horas. |

Com a flag ligada, o resolver guarda o `awc` (`Awin.saveClickId` do `eitri-shopping-vtex-shared`) junto do horário do clique. O clique conta para a compra durante as horas definidas em `expirationTime`, mesmo que o app seja fechado e reaberto nesse intervalo. Depois disso ele é descartado e a compra deixa de ser atribuída à Awin. Um clique novo substitui o anterior e reinicia a contagem. Junto do clique vai o `utm_source` do mesmo link, que a Awin recebe como canal (`ch`) da conversão — sem `utm_source`, o canal é o padrão da rede (`aw`). Fora isso o `awc` é lido e guardado por conta própria, **sem vínculo com o fluxo das UTMs**: um link só com `awc` é capturado do mesmo jeito, nenhuma UTM é criada ou alterada por causa dele, e as UTMs do mesmo link seguem o caminho normal, com a janela de 30 dias delas.

> [!NOTE]
> O resolver só guarda o clique. Quem registra a conversão na Awin é o próprio `eitri-shopping-vtex-shared`, no fim do pagamento — o Eitri-app de checkout da sua aplicação não precisa de código nenhum, só da versão do shared que tem a integração.

#### Links do MMP da Eitri

Quem resolve os links curtos do MMP (`https://<subdomínio>.eitri.tech/<código>`) é o app nativo, com a integração `eitriMmp`: ele chama o MMP e entrega ao resolver o `deepLink` do link pelo scheme do app, com a campanha como UTMs (ex.: `scla://produto-x/p?utm_source=instagram`). O resolver não precisa de configuração para isso.

O `deepLink` do link é um path do site da loja, sem prefixo. Pelo scheme, além dos caminhos com prefixo (`product/`, `category/`, `search/`…), o resolver entende:

| Path | Destino |
| --- | --- |
| termina em `/p` (`/produto-x/p`) | PDP pelo slug |
| landing page cadastrada no CMS (`/especial/cliente-a`) | Landing page |
| departamento ou categoria da VTEX (`/livros`, `/livros/didaticos`) | Catálogo, conferido pelo `pagetype` da VTEX |
| com `?map=` ou `filter.` | Catálogo com os filtros |

Um path que não é nenhum desses fecha o resolver, como antes. Quando o MMP não resolve o link (código desativado, sem conexão), o app entrega a URL curta: o resolver fecha e o app fica na home. `mmp.linkDomain` no remote config troca o domínio dos links curtos (padrão `eitri.tech`).

### Personalizando deeplinks para seu app

Alem dos deeplinks padrão, você pode definir deeplinks customizados para seu App para expandir ainda mais as possibilidades de tratamento e abertura de páginas do seu aplicativo. Para isso existem 2 métodos:

#### Personalizando deeplinks pelo CMS (Vtex)

Para personalizar os deeplinks e seus comportamentos pelo CMS da Vtex, basta cadastrar uma página do tipo Deeplink e incluir componentes do tipo "deeplink" dentro dela.

Cada componente cadastrado define termos de `path` e, quando o deeplink contém algum desses termos, o usuário é direcionado ao destino configurado.

A ordem dos componentes na página define a prioridade (vale o primeiro que encontrar um termo).

##### Configurando o CMS
Se eu aplicativon ainda não tem este recurso mas você deseja utilizar, basta incluir no CMS do app (arquivos `content-types.json` e `sections.json`) o content type `deeplink` e o componente `deeplink` conforme as recomendações abaixo:

``content-types.json``

```json
{
    "id": "deeplink",
    "name": "Deeplinks",
    "scopes": ["deeplink"],
    "isSingleton": true,
    "configurationSchemaSets": []
}
```

``sections.json``

O componente `deeplink` completo, com todo o schema, está no arquivo de exemplo [public/sections.json](public/sections.json) (último item da lista). O arquivo [public/content-types.json](public/content-types.json) mostra o content type acima junto dos demais content types de um app.

##### Campos do componente

`path`: lista de termos que deseja identificar no deeplink  
`action`: destino do redirecionamento, no mesmo modelo dos banners da home (`type`, `value`, `sort` e `title`)  
`remoteConfigKey` (opcional): o redirecionamento só é aplicado quando esta chave estiver habilitada  
`startDate` / `endDate` (opcionais): período de vigência do redirecionamento  
`name` (opcional): identificação interna

#### Tipos de ação (`action.type`)

| Tipo | `value` | Destino |
|---|---|---|
| `link` | URL completa (com `https://`) | Abre a URL via WebFlow |
| `product` | Id ou slug do produto | PDP |
| `collection` | Id da coleção | Listagem de produtos da coleção |
| `category` | Caminho da categoria (`cat1/cat2/cat3`) | Listagem de produtos da categoria |
| `search` | Termo de busca | Resultado da busca |
| `page` | Nome da landing page no CMS | Landing page |
| `path` | Path do site (aceita `map`, `filter.*` e `sort`) | Listagem de produtos |
| `brand` | Nome da marca | Listagem de produtos da marca |
| `cart` | — | Carrinho |
| `account` | Opcional: nome da view do Eitri-app de conta (ex: `AboutUs`) | View informada ou, sem `value`, a página inicial da conta |
| `wishlist` | — | Favoritos (`account`, rota `Wishlist`) |
| `orders` | — | Meus pedidos (`account`, rota `OrderList`) |

Para `collection`, `category` e `brand`, o campo `sort` define a ordenação e `title` o título exibido na listagem.



> [!IMPORTANT]
> Você só pode ter uma página de deeplinks mas pode ter ilimitados deeplinks configurados.
> A ordem dos deeplinks cadastrados é a ordem de prioridade no direcionamento.
> Ao criar a página Deeplinks no CMS ela tem prioridade sobre qualquer mapeamento de deeplinks feito no remote config Eitri conforme a descrição do próximo item

#### [OBSOLETO] entrada deeplinks no remote config Eitri

Os redirecionamentos do CMS são avaliados **antes** do `deeplinkMap` da configuração remota, mas ele continua funcionando normalmente.

Inclua em qualquer parte da raiz do JSON o `deeplink` com `deeplinkMap` dentro dele. Em `deeplinkMap` você deve criar um array com um objeto para cada personalização de path que deseja receber e tratar.

Exemplo:

```json
{
    "deeplink": {
        "deeplinkMap": [
            {
                "path": [
                    "novidades"
                ],
                "slug": "my-eitri-app-home",
                "params": {
                    "route": "ProductCatalog",
                    "facets": [
                        {
                            "productClusterIds": 139
                        }
                    ]
                }
            },
            {
                "path": [
                    "outlet"
                ],
                "slug": "my-eitri-app-home",
                "params": {
                    "route": "ProductCatalog",
                    "facets": [
                        {
                            "productClusterIds": 165
                        }
                    ]
                }
            }
        ]
    }
}
```

Onde:

`path`: é o termo que deseja identificar no caminho do deeplink
`slug`: é o slug do Eitri-app de seu app para qual deseja direcionar o usuário
`params`: são os [parâmetros de inicialização](https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos) que deseja enviar ao Eitri-app quando ele for chamado 

> [!NOTE]
> Quando `route` for `ProductCatalog` e `facets` (e opcionalmente `sort` e `query`) estiverem direto em `params`, o resolver os move para `params` dos parâmetros de inicialização, que é onde a home lê os filtros. Entradas que já usam `params.params.facets` continuam funcionando.

### Criando seu próprio Deeplink Resolver

Caso as personalizações não atendam suas necessidades, é possível tambem criar seu próprio Eitri-app de tratamento de deeplinks para manipular completamente o código uilizado.

Para isso, utilize o [`eitri create` com o parâmetro `--template`](https://docs.eitri.tech/pt/eitri-cli/#opcoes-disponiveis_1) e selecione o template `eitri-shopping-addons-deeplink-resolver`.

Desta forma, ao invés de utilizar nosso Eitri-app de tratamento de deeplinks você poderá personalizar completamente os comportamentos e código de seu Eitri-app para atender as mais variadas necessidades.

> [!WARNING]
> Após a criação, você deve incluir o **slug do seu Eitri-app** recém criado na entrada `deeplinkResolver` em sua configuração de ambiente [conforme descrito anteriormente](#deeplinkresolver).

Usando esta estratégia, sempre que seu app for aberto a partir de um deeplink, o acesso será direcionado para este Eitri-app passando como [parâmetros de inicialização]((https://cdn.83io.com.br/library/eitri-bifrost/doc/latest/classes/Bifrost.html#getInitializationInfos)) as informações recebidas no deeplink para que você trate da maneira mais adequada.