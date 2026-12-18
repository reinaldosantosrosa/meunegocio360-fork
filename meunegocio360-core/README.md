# meunegocio360-core

## PostgreSQL

O módulo Núcleo usa PostgreSQL 18. Configure a conexão pelas variáveis de
ambiente já consumidas por `application.yaml`:

```text
DB_URL=jdbc:postgresql://localhost:5432/meunegocio360_core
DB_USER=...
DB_PASSWORD=...
```

O Flyway executa as migrations específicas de PostgreSQL em
`src/main/resources/db/migration/postgresql`. As migrations MySQL anteriores
foram preservadas em `src/main/resources/db/migration` e não são carregadas
pelo módulo. A migration inicial cria a collation ICU `mn360_ci_ai`, usada para
manter buscas e unicidade de texto sem distinção de caixa ou acentos; o servidor
PostgreSQL deve ter suporte a ICU.

Flyway cria o schema PostgreSQL, mas não transfere os dados do banco MySQL
existente. Se for necessário preservá-los, faça uma migração de dados separada
antes de apontar a aplicação para o PostgreSQL.
