import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
export const show = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/pos',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
show.url = (options?: RouteQueryOptions) => {
    return show.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
show.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
show.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
    const showForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
        showForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\PosController::show
 * @see app/Modules/Sales/Http/Controllers/PosController.php:34
 * @route '/pos'
 */
        showForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
export const checkout = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: checkout.url(options),
    method: 'post',
})

checkout.definition = {
    methods: ["post"],
    url: '/pos/checkout',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
checkout.url = (options?: RouteQueryOptions) => {
    return checkout.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
checkout.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: checkout.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
    const checkoutForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: checkout.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
        checkoutForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: checkout.url(options),
            method: 'post',
        })
    
    checkout.form = checkoutForm
const PosController = { show, checkout }

export default PosController