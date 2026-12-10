import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
export const rotate = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(options),
    method: 'post',
})

rotate.definition = {
    methods: ["post"],
    url: '/restaurant/queue-display/rotate',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
rotate.url = (options?: RouteQueryOptions) => {
    return rotate.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
rotate.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
    const rotateForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: rotate.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
        rotateForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: rotate.url(options),
            method: 'post',
        })
    
    rotate.form = rotateForm
const queueDisplay = {
    rotate: Object.assign(rotate, rotate),
}

export default queueDisplay