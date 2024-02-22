# Possible Schema Design

Here's a possible schema design with considerations for your queries:

## Base Table:

### Partition Key (PK): entityType (String - 'USER', 'ORG', 'APIKEY')
### Sort Key (SK): id (String)

For 'USER': id (String)

For 'ORG': id (String)

For 'APIKEY': id (String)


### Query-Driven Secondary Indexes:

- GSI1 (for retrieving *organizations and associated users*):

Partition Key: orgID

## Query pattern
1. *Get the API Key data:*

Table Query: PK='APIKEY', SK='apiKeyID'

2. *Get the user data:*

Table Query: PK='USER', SK='userID'

3. *Get the organization data and related users:*

GSI1 Query: PK='orgID'

### Item example for each entity

#### User example
```json
{
    "entityType": "USER",
    "id": "u#12345",
    "orgId": "org-xyz",
    "orgName": "Acme Corporation",
    "userData": {
        "name": "Jane Smith",
        "email": "jane.smith@example.com",
        "signUpDate": "2023-12-27" 
    }
}
```

#### Org example
```json
{
    "entityType": "ORG",
    "id": "org-xyz",
    "orgData": {
        "name": "Acme Corporation",
        "address": "123 Main Street, Anytown, USA",
        "industry": "Technology" 
    }
}
```
#### APIKEY example
```json
{
    "entityType": "APIKEY",
    "id": "a#a8b45c7d-1234-4567-90ab-f6e5d3c2b1a9", 
    "apiKeyData": {
        "creationDate": "2024-02-22",
        "permissions": ["read_products", "update_inventory"],
        "status": "active" 
    }
}
```