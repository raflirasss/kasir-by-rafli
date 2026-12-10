import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
import tables from './tables'
import queueDisplay from './queue-display'
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/restaurant',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::index
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:28
 * @route '/restaurant'
 */
        indexForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    index.form = indexForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
export const settings = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: settings.url(options),
    method: 'put',
})

settings.definition = {
    methods: ["put"],
    url: '/restaurant/settings',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
settings.url = (options?: RouteQueryOptions) => {
    return settings.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
settings.put = (options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: settings.url(options),
    method: 'put',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
    const settingsForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: settings.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::settings
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:51
 * @route '/restaurant/settings'
 */
        settingsForm.put = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: settings.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    settings.form = settingsForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
export const qr = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: qr.url(options),
    method: 'get',
})

qr.definition = {
    methods: ["get","head"],
    url: '/restaurant/qr',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.url = (options?: RouteQueryOptions) => {
    return qr.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: qr.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
qr.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: qr.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
    const qrForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: qr.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
        qrForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: qr.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::qr
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:84
 * @route '/restaurant/qr'
 */
        qrForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: qr.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    qr.form = qrForm
const restaurant = {
    index: Object.assign(index, index),
settings: Object.assign(settings, settings),
tables: Object.assign(tables, tables),
qr: Object.assign(qr, qr),
queueDisplay: Object.assign(queueDisplay, queueDisplay),
}

export default restaurant