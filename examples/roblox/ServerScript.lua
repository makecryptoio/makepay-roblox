-- Place MakePayServer in ServerScriptService or ReplicatedStorage and update the require path.

local Players = game:GetService("Players")
local ServerScriptService = game:GetService("ServerScriptService")

local MakePay = require(ServerScriptService:WaitForChild("MakePayServer"))

MakePay.configure({
    baseUrl = "https://your-relay.example",
    relaySecret = "server-to-relay-secret",
})

Players.PlayerAdded:Connect(function(player)
    local ok, result = MakePay.createPaymentLink(player, {
        sku = "vip_rank",
        title = "VIP Rank",
        amount = "4.99",
        currency = "USD",
    })

    if ok then
        print(("MakePay checkout for %s: %s"):format(player.Name, result.checkoutUrl))
    else
        warn(("MakePay payment link failed for %s: %s"):format(player.Name, tostring(result)))
    end
end)

