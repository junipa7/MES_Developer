SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MaterialInventory] (
    [WhereHouse] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Material] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Qty] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_MaterialInventory] PRIMARY KEY CLUSTERED ([WhereHouse] ASC, [Material] ASC, [Status] ASC)
);
GO
