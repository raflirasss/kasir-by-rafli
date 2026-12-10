import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
export const select = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: select.url(options),
    method: 'post',
})

select.definition = {
    methods: ["post"],
    url: '/branches/switch',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
select.url = (options?: RouteQueryOptions) => {
    return select.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
select.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: select.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
    const selectForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: select.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
        selectForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: select.url(options),
            method: 'post',
        })
    
    select.form = selectForm
/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/branches',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::index
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:21
 * @route '/branches'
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
* @see \App\Modules\Branches\Http\Controllers\BranchController::store
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:51
 * @route '/branches'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/branches',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::store
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:51
 * @route '/branches'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::store
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:51
 * @route '/branches'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::store
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:51
 * @route '/branches'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::store
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:51
 * @route '/branches'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::update
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:60
 * @route '/branches/{branch}'
 */
export const update = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/branches/{branch}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::update
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:60
 * @route '/branches/{branch}'
 */
update.url = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { branch: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { branch: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    branch: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        branch: typeof args.branch === 'object'
                ? args.branch.id
                : args.branch,
                }

    return update.definition.url
            .replace('{branch}', parsedArgs.branch.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::update
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:60
 * @route '/branches/{branch}'
 */
update.patch = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::update
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:60
 * @route '/branches/{branch}'
 */
    const updateForm = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::update
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:60
 * @route '/branches/{branch}'
 */
        updateForm.patch = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::destroy
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:69
 * @route '/branches/{branch}'
 */
export const destroy = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/branches/{branch}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::destroy
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:69
 * @route '/branches/{branch}'
 */
destroy.url = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { branch: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { branch: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    branch: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        branch: typeof args.branch === 'object'
                ? args.branch.id
                : args.branch,
                }

    return destroy.definition.url
            .replace('{branch}', parsedArgs.branch.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\BranchController::destroy
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:69
 * @route '/branches/{branch}'
 */
destroy.delete = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::destroy
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:69
 * @route '/branches/{branch}'
 */
    const destroyForm = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\BranchController::destroy
 * @see app/Modules/Branches/Http/Controllers/BranchController.php:69
 * @route '/branches/{branch}'
 */
        destroyForm.delete = (args: { branch: string | { id: string } } | [branch: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const branches = {
    select: Object.assign(select, select),
index: Object.assign(index, index),
store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default branches