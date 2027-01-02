SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[WhereHouse] (
    [WhereHouse] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Type] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Factory] smallint NOT NULL,
    [Line] smallint NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_WhereHouse] PRIMARY KEY CLUSTERED ([WhereHouse] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_WhereHouse_Type_Factory_Line] ON [dbo].[WhereHouse] ([Type] ASC, [Factory] ASC, [Line] ASC) WITH (FILLFACTOR = 70);
GO
