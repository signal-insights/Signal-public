// Localize the displayed topic without altering source CSV values or classification keys.
const topicNames=new Map([
 ['Импорт и экспорт','Import and export'],
 ['Интеграция с почтой','Email integration'],
 ['Права доступа','Access rights'],
 ['Производительность','Performance'],
 ['Авторизация','Authentication'],
 ['Отчёты и аналитика','Reports and analytics'],
 ['Карточка сделки','Deal card'],
 ['Автоматизация','Automation'],
 ['Массовые операции','Bulk actions'],
 ['Дублирование данных','Duplicate data'],
 ['Фильтры и поиск','Filters and search'],
 ['Уведомления','Notifications'],
 ['Другое','Other']
])
export const topicLabel=topic=>topicNames.get(topic)??topic
