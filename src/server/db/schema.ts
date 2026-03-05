import { pgTable, serial, text, varchar, timestamp, integer, boolean } from 'drizzle-orm/pg-core';

export const sources = pgTable('sources', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 200 }).notNull(),
    nameEn: varchar('name_en', { length: 200 }),
    rssUrl: text('rss_url').notNull(),
    websiteUrl: text('website_url'),
    language: varchar('language', { length: 10 }).default('en'),
    category: varchar('category', { length: 50 }),
    sourceType: varchar('source_type', { length: 20 }).default('rss'),
    priority: varchar('priority', { length: 5 }).default('P2'),
    pollInterval: integer('poll_interval').default(900), // in seconds
    isActive: boolean('is_active').default(true),
    iconUrl: text('icon_url'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
});

export const articles = pgTable('articles', {
    id: serial('id').primaryKey(),
    sourceId: integer('source_id').references(() => sources.id),
    guid: varchar('guid', { length: 500 }).unique(),
    url: text('url').notNull(),
    titleOriginal: text('title_original'),
    titleZh: text('title_zh'),
    summaryOriginal: text('summary_original'),
    summaryZh: text('summary_zh'),
    contentOriginal: text('content_original'),
    language: varchar('language', { length: 10 }),
    category: varchar('category', { length: 50 }),
    tags: text('tags').array(),
    importance: varchar('importance', { length: 10 }).default('normal'),
    isTranslated: boolean('is_translated').default(false),
    translationError: text('translation_error'),
    author: varchar('author', { length: 200 }),
    publishedAt: timestamp('published_at'),
    fetchedAt: timestamp('fetched_at').defaultNow(),
    translatedAt: timestamp('translated_at'),
    createdAt: timestamp('created_at').defaultNow(),
});

export const categories = pgTable('categories', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 50 }).notNull().unique(),
    slug: varchar('slug', { length: 50 }).notNull().unique(),
    icon: varchar('icon', { length: 10 }),
    color: varchar('color', { length: 20 }),
    sortOrder: integer('sort_order').default(0),
});

export const breakingNews = pgTable('breaking_news', {
    id: serial('id').primaryKey(),
    articleId: integer('article_id').references(() => articles.id),
    headline: text('headline').notNull(),
    isActive: boolean('is_active').default(true),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
});

export const configs = pgTable('configs', {
    key: varchar('key', { length: 100 }).primaryKey(),
    value: text('value'),
    updatedAt: timestamp('updated_at').defaultNow(),
});
