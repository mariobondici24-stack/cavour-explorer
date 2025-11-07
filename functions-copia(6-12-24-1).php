<?php
/**
 * react Theme functions and definitions
 *
 * @link https://developer.wordpress.org/themes/basics/theme-functions/
 *
 * @package react
 * @since 1.0.0
 */

/**
 * Define Constants
 */
define('CHILD_THEME_REACT_VERSION', '1.0.0');

/**
 * Enqueue styles
 */
function child_enqueue_styles() {
    wp_enqueue_style('react-theme-css', get_stylesheet_directory_uri() . '/style.css', array('astra-theme-css'), CHILD_THEME_REACT_VERSION, 'all');
}
add_action('wp_enqueue_scripts', 'child_enqueue_styles', 15);

/**
 * Register a new endpoint in the REST API for OpenAI
 */
add_action('rest_api_init', function () {
    // Register the OpenAI chat route
    register_rest_route('my-openai-chatbot/v1', '/chat/', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'handle_openai_chat_request',
        'permission_callback' => '__return_true'
    ));
    
    // Register the custom menu route with language support
    register_rest_route('custom/v1', '/menu/(?P<menu_name>\w+)', array(
        'methods' => 'GET',
        'callback' => 'get_menu_data',
    ));
});

function handle_openai_chat_request(WP_REST_Request $request) {
    $params = $request->get_json_params();
    $prompt = sanitize_text_field($params['message']); // Sanitizza il messaggio inviato dall'utente

    $api_key = get_option('openai_api_key'); // Recupera la chiave API salvata nelle impostazioni di WordPress

    // Prepara l'array di dati da inviare ad OpenAI
    $data = [
        'model' => 'ft:gpt-3.5-turbo-0125:personal::9Kj1IUOZ', // Usa il nome del modello corretto per le chat
        'messages' => [
            ['role' => 'system', 'content' => 'Sei Camillo Benso, conte di Cavour, vissuto nel XIX secolo...'],
            ['role' => 'user', 'content' => $prompt]
        ],
    ];

    // Inizializza cURL all'endpoint di chat
    $ch = curl_init('https://api.openai.com/v1/chat/completions');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $api_key
    ]);

    // Esegue la chiamata API
    $response = curl_exec($ch);

    // Controlla se ci sono errori con cURL
    if (curl_errno($ch)) {
        error_log('CURL error: ' . curl_error($ch));
        curl_close($ch);
        return new WP_Error('curl_error', 'Errore di comunicazione con OpenAI');
    }

    curl_close($ch);

    // Decodifica la risposta JSON
    $decoded_response = json_decode($response, true);

    // Log della risposta completa
    error_log('OpenAI response: ' . print_r($decoded_response, true));

    // Verifica che la risposta contenga il testo e rispondi di conseguenza
    if (isset($decoded_response['choices'][0]['message']['content'])) {
        $reply = $decoded_response['choices'][0]['message']['content'];
        return new WP_REST_Response(['reply' => $reply], 200);
    } else {
        error_log('OpenAI response error: ' . print_r($decoded_response, true));
        return new WP_Error('openai_error', 'Errore nella risposta di OpenAI');
    }
}

/**
 * Funzione per ottenere i dati del menu con supporto multilingua
 */
function get_menu_data($data) {
    $menu_name = $data['menu_name'];
    $lang = isset($_GET['lang']) ? $_GET['lang'] : 'it'; // Recupera la lingua dal parametro GET, default 'it'
    
    switch_to_locale($lang); // Cambia la lingua

    $menu_items = wp_get_nav_menu_items($menu_name);
    
    if (!$menu_items) {
        restore_previous_locale(); // Ripristina la lingua precedente
        return new WP_Error('no_menu', 'Menu not found', array('status' => 404));
    }

    $menu_data = array_map(function ($item) {
        return [
            'title' => $item->title,
            'url' => $item->url,
        ];
    }, $menu_items);

    restore_previous_locale(); // Ripristina la lingua precedente
    return $menu_data;
}

/**
 * Funzione per creare un endpoint personalizzato utile al multilingua
 */
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/translations/(?P<id>\d+)', [
        'methods' => 'GET',
        'callback' => 'get_page_translations',
        'args' => [
            'id' => [
                'validate_callback' => function ($param, $request, $key) {
                    return is_numeric($param);
                }
            ],
        ],
    ]);
});

function get_page_translations($data) {
    $page_id = $data['id'];
    $translations = [];

    if (function_exists('pll_get_post_translations')) {
        $translations = pll_get_post_translations($page_id);
    }

    return rest_ensure_response($translations);
}