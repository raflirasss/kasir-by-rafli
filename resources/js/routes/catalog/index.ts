import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
import products from './products'
import categories from './categories'
import taxRates from './tax-rates'
import modifierGroups from './modifier-groups'
import discounts from './discounts'
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
export const settings = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: settings.url(options),
    method: 'get',
})

settings.definition = {
    methods: ["get","head"],
    url: '/catalog/settings',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
settings.url = (options?: RouteQueryOptions) => {
    return settings.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
settings.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: settings.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
settings.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: settings.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
    const settingsForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: settings.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
        settingsForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: settings.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Catalog\Http\Controllers\CatalogSettingsController::settings
 * @see app/Modules/Catalog/Http/Controllers/CatalogSettingsController.php:30
 * @route '/catalog/settings'
 */
        settingsForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: settings.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    settings.form = settingsForm
const catalog = {
    products: Object.assign(products, products),
settings: Object.assign(settings, settings),
categories: Object.assign(categories, categories),
taxRates: Object.assign(taxRates, taxRates),
modifierGroups: Object.assign(modifierGroups, modifierGroups),
discounts: Object.assign(discounts, discounts),
}

export default catalog