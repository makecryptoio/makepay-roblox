--!strict

local HttpService = game:GetService("HttpService")

local MakePay = {}

local baseUrl = ""
local relaySecret: string? = nil

export type Config = {
    baseUrl: string,
    relaySecret: string?,
}

export type PaymentLinkRequest = {
    sku: string?,
    title: string,
    description: string?,
    amount: string,
    currency: string,
    returnUrl: string?,
    successUrl: string?,
    failureUrl: string?,
}

function MakePay.configure(config: Config)
    baseUrl = string.gsub(config.baseUrl or "", "/+$", "")
    relaySecret = config.relaySecret
end

local function request(path: string, body: {[string]: any})
    if baseUrl == "" then
        return false, "MakePay relay base URL is not configured."
    end

    local headers = {
        ["Content-Type"] = "application/json",
        ["Accept"] = "application/json",
    }

    if relaySecret and relaySecret ~= "" then
        headers["X-MakePay-Relay-Secret"] = relaySecret
    end

    local ok, response = pcall(function()
        return HttpService:RequestAsync({
            Url = baseUrl .. path,
            Method = "POST",
            Headers = headers,
            Body = HttpService:JSONEncode(body),
        })
    end)

    if not ok then
        return false, tostring(response)
    end

    local decoded
    local decodeOk, decodeError = pcall(function()
        decoded = HttpService:JSONDecode(response.Body)
    end)

    if not decodeOk then
        return false, "MakePay relay returned invalid JSON: " .. tostring(decodeError)
    end

    if not response.Success then
        if typeof(decoded) == "table" and decoded.error then
            return false, tostring(decoded.error)
        end
        return false, response.StatusMessage
    end

    return true, decoded
end

function MakePay.createPaymentLink(player: Player, input: PaymentLinkRequest)
    local body = {
        sku = input.sku,
        title = input.title,
        description = input.description,
        amount = input.amount,
        currency = input.currency,
        returnUrl = input.returnUrl,
        successUrl = input.successUrl,
        failureUrl = input.failureUrl,
        playerUserId = player.UserId,
        playerName = player.Name,
    }

    return request("/api/makepay/payment-links", body)
end

return MakePay

