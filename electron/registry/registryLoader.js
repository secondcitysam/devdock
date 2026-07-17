const fs = require("fs")
const path = require("path")

function loadServices() {

    const registryPath = path.join(__dirname, "services.json")

    if (!fs.existsSync(registryPath)) {

        console.error("Service registry missing")

        return []

    }

    const raw = fs.readFileSync(registryPath)

    try {

        const services = JSON.parse(raw)

        return services

    } catch (err) {

        console.error("Invalid registry JSON", err)

        return []

    }

}

function extractDomain(url) {

    try {

        const parsed = new URL(url)

        return parsed.hostname

    } catch {

        return null

    }

}

function getAllowedDomains(services) {

    const domains = new Set()

    services.forEach(service => {

        const domain = extractDomain(service.url)

        if (domain) domains.add(domain)

    })

    return Array.from(domains)

}

function getServicesByType(services, type) {

    return services.filter(service => service.type === type)

}

module.exports = {

    loadServices,
    getAllowedDomains,
    getServicesByType,
    extractDomain

}