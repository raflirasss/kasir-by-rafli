import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::store
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:25
 * @route '/catalog/modifier-groups'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/catalog/modifier-groups',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::store
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:25
 * @route '/catalog/modifier-groups'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::store
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:25
 * @route '/catalog/modifier-groups'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::store
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:25
 * @route '/catalog/modifier-groups'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::store
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:25
 * @route '/catalog/modifier-groups'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::update
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:35
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
export const update = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

update.definition = {
    methods: ["put"],
    url: '/catalog/modifier-groups/{modifierGroup}',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::update
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:35
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
update.url = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { modifierGroup: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { modifierGroup: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    modifierGroup: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        modifierGroup: typeof args.modifierGroup === 'object'
                ? args.modifierGroup.id
                : args.modifierGroup,
                }

    return update.definition.url
            .replace('{modifierGroup}', parsedArgs.modifierGroup.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::update
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:35
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
update.put = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::update
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:35
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
    const updateForm = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::update
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:35
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
        updateForm.put = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:45
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
export const destroy = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/catalog/modifier-groups/{modifierGroup}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:45
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
destroy.url = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { modifierGroup: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { modifierGroup: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    modifierGroup: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        modifierGroup: typeof args.modifierGroup === 'object'
                ? args.modifierGroup.id
                : args.modifierGroup,
                }

    return destroy.definition.url
            .replace('{modifierGroup}', parsedArgs.modifierGroup.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:45
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
destroy.delete = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:45
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
    const destroyForm = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Catalog\Http\Controllers\ModifierGroupController::destroy
 * @see app/Modules/Catalog/Http/Controllers/ModifierGroupController.php:45
 * @route '/catalog/modifier-groups/{modifierGroup}'
 */
        destroyForm.delete = (args: { modifierGroup: string | { id: string } } | [modifierGroup: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const modifierGroups = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default modifierGroups