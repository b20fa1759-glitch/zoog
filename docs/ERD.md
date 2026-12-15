# ERD — Зоог өгөгдлийн сан

9 хүснэгт. GitHub дээр энэ диаграм автоматаар зурагдана. Зураг болгох бол https://mermaid.live руу хуулна.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ ORDERS : "1:N захиалга өгнө"
    RESTAURANTS ||--o{ MENU_ITEMS : "1:N цэстэй"
    RESTAURANTS ||--o{ ORDERS : "1:N захиалга авна"
    RESTAURANTS ||--o{ RESTAURANT_CATEGORIES : ""
    CATEGORIES ||--o{ RESTAURANT_CATEGORIES : ""
    ORDERS ||--o{ ORDER_ITEMS : ""
    MENU_ITEMS ||--o{ ORDER_ITEMS : ""
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "1:N явцын түүх"
    ORDERS ||--o{ PAYMENTS : "1:N төлбөрийн оролдлого"
    PROFILES ||--o{ PAYMENTS : "1:N"

    PROFILES {
        uuid id PK "FK → auth.users"
        text full_name
        text phone
        text role "user | admin"
        timestamptz created_at
    }
    CATEGORIES {
        bigint id PK
        text name UK
    }
    RESTAURANTS {
        bigint id PK
        text name
        text description
        text address
        text phone
        text image_url
        float lat
        float lng
        time open_time
        time close_time
        smallint price_level "1-3"
        int delivery_fee
        bool is_active
        timestamptz created_at
    }
    RESTAURANT_CATEGORIES {
        bigint restaurant_id PK,FK
        bigint category_id PK,FK
    }
    MENU_ITEMS {
        bigint id PK
        bigint restaurant_id FK
        text name
        text description
        int price
        text image_url
        bool is_available
    }
    ORDERS {
        bigint id PK
        uuid user_id FK
        bigint restaurant_id FK
        text status "pending→paid→preparing→delivering→delivered"
        int subtotal
        int delivery_fee
        int total
        text delivery_address
        float delivery_lat
        float delivery_lng
        float courier_lat
        float courier_lng
        text phone
        text note
        timestamptz created_at
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint menu_item_id FK
        int quantity
        int unit_price
    }
    PAYMENTS {
        bigint id PK
        bigint order_id FK
        uuid user_id FK
        text provider "qpay"
        text provider_ref UK "Botxon invoice id"
        int amount
        text currency "MNT"
        text status "pending|paid|failed|expired"
        timestamptz created_at
        timestamptz paid_at
    }
    ORDER_STATUS_HISTORY {
        bigint id PK
        bigint order_id FK
        text status
        timestamptz created_at
    }
```

## Холбоосууд

| Төрөл | Хүснэгтүүд | Тайлбар |
|---|---|---|
| 1:1 | auth.users — profiles | Нэвтрэх бүртгэл бүрт нэг профайл |
| 1:N | restaurants — menu_items | Нэг ресторан олон хоолтой |
| 1:N | profiles — orders | Нэг хэрэглэгч олон захиалга өгнө |
| 1:N | restaurants — orders | Нэг ресторан олон захиалга авна |
| 1:N | orders — order_status_history | Захиалгын төлөв бүрийн цаг |
| 1:N | orders — payments | Нэг захиалгад олон төлбөрийн оролдлого (цуцалж дахин төлж болно) |
| **N:M** | restaurants — categories | `restaurant_categories` холбох хүснэгтээр. Нэг ресторан олон ангилалтай (KFC = Тахиа + Бургер) |
| **N:M** | orders — menu_items | `order_items` холбох хүснэгтээр, тоо ширхэг болон тухайн үеийн үнэтэй |

## RLS бодлого (товч)

| Хүснэгт | Унших | Бичих |
|---|---|---|
| categories, restaurants, menu_items, restaurant_categories | Бүх хүн (зочин ч) | Зөвхөн админ |
| profiles | Өөрийнх / админ | Өөрийнх (role-оо өөрчилж чадахгүй) / админ |
| orders | Өөрийнх / админ | Үүсгэх: `place_order()` функцээр · Төлөв өөрчлөх: зөвхөн админ |
| order_items, order_status_history | Эцэг захиалга нь өөрийнх / админ | Зөвхөн функц/trigger |
| payments | Өөрийнх / админ | Зөвхөн Edge Function (service_role) |
| storage `images` | Бүх хүн | Зөвхөн админ, 2MB, jpg/png/webp |
