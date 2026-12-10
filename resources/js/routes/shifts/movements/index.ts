import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
export const store = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/shifts/{session}/movements',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
store.url = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { session: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { session: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    session: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        session: typeof args.session === 'object'
                ? args.session.id
                : args.session,
                }

    return store.definition.url
            .replace('{session}', parsedArgs.session.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
store.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
    const storeForm = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
        storeForm.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
const movements = {
    store: Object.assign(store, store),
}

export default movements