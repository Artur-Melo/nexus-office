"""Camada de persistência (planejada para a Fase 2).

Contrato arquitetural:
- Somente esta camada conhece SQL.
- Serviços conversam com repositórios, nunca com o banco diretamente.
- SQLite será o motor inicial; a migração futura deve exigir mudanças apenas aqui.

Nada está implementado nesta fase. Nenhum arquivo de banco é criado.
"""
