import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/inventory/recipes',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::index
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:23
 * @route '/inventory/recipes'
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
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::update
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:60
 * @route '/inventory/recipes/{variant}'
 */
export const update = (args: { variant: string | { id: string } } | [variant: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

update.definition = {
    methods: ["put"],
    url: '/inventory/recipes/{variant}',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::update
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:60
 * @route '/inventory/recipes/{variant}'
 */
update.url = (args: { variant: string | { id: string } } | [variant: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { variant: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { variant: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    variant: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        variant: typeof args.variant === 'object'
                ? args.variant.id
                : args.variant,
                }

    return update.definition.url
            .replace('{variant}', parsedArgs.variant.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::update
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:60
 * @route '/inventory/recipes/{variant}'
 */
update.put = (args: { variant: string | { id: string } } | [variant: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::update
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:60
 * @route '/inventory/recipes/{variant}'
 */
    const updateForm = (args: { variant: string | { id: string } } | [variant: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\RecipeController::update
 * @see app/Modules/Inventory/Http/Controllers/RecipeController.php:60
 * @route '/inventory/recipes/{variant}'
 */
        updateForm.put = (args: { variant: string | { id: string } } | [variant: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
const RecipeController = { index, update }

export default RecipeController